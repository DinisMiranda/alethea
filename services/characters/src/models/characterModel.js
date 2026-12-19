import mongoose from 'mongoose';

const resource = new mongoose.Schema({ atual: { type: Number, required: true }, maximo: { type: Number, required: true } }, { _id: false });
const skill = new mongoose.Schema({ nome: { type: String, required: true }, atributo: String, bonus: { type: Number, default: 0 }, treinada: { type: Boolean, default: false }, treino: Number, outro: Number }); // sem default: numa ficha antiga, 0 apagaria o bónus ao regravar
const ritual = new mongoose.Schema({ nome: { type: String, required: true }, circulo: Number, custo: String, formulas: { type: Map, of: String }, descricao: String });
const weapon = new mongoose.Schema({ nome: { type: String, required: true }, dano: String, critico: String, alcance: String, tipo: String });

/**
 * Uma ficha por documento. Cada sistema de jogo tem campos diferentes:
 * os comuns estão tipados e o resto vai em "extra", sem obrigar a mudar o esquema.
 */
const characterSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, index: true },
    campaignId: { type: String, index: true },
    system: { type: String, required: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    avatarUrl: String,
    descricao: { type: String, maxlength: 500 },
    historia: { type: String, maxlength: 5000 }, // privada: só o dono a recebe (characterService)
    origin: String,
    class: String,
    level: Number,
    attributes: { type: Map, of: Number, default: {} },
    // pv, pe, san (Ordem), fome, vontade (Vampiro), sorte (Cthulhu)…: cada sistema tem os seus.
    resources: { type: Map, of: resource, default: {} },
    skills: [skill],
    rituals: [ritual],
    weapons: [weapon],
    inventory: [{ nome: String, quantidade: { type: Number, default: 1 }, _id: false }],
    extra: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, toJSON: { virtuals: true, versionKey: false, transform: (_, r) => { r.id = r._id.toString(); delete r._id; return r; } } },
);

export const Character = mongoose.model('Character', characterSchema);

export const characterModel = {
  list: (filter) => Character.find(filter).sort({ updatedAt: -1 }),
  findById: (id) => (mongoose.isValidObjectId(id) ? Character.findById(id) : null),
  create: (data) => Character.create(data),
  update: (id, data) => Character.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true }),
  remove: (id) => Character.findByIdAndDelete(id),
  /** Acrescenta só se a lista tiver menos de "limite" itens; devolve null se estiver cheia. */
  pushItem: (id, field, item, limite = 60) =>
    Character.findOneAndUpdate({ _id: id, [`${field}.${limite - 1}`]: { $exists: false } }, { $push: { [field]: item } }, { new: true, runValidators: true }),
  pullItem: (id, field, itemId) => Character.findByIdAndUpdate(id, { $pull: { [field]: { _id: itemId } } }, { new: true }),
  removeByOwner: (ownerId) => Character.deleteMany({ ownerId }),
  /** Tira as fichas de uma campanha (todas, ou só as de um dono): continuam do dono, sem campanha. */
  soltarDaCampanha: (campaignId, ownerId) => Character.updateMany({ campaignId, ...(ownerId ? { ownerId } : {}) }, { $unset: { campaignId: 1 } }),
};
