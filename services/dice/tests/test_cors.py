from fastapi.testclient import TestClient

from app.main import app


@app.get("/api/dice/_teste_erro", include_in_schema=False)
async def _rebenta():
    raise RuntimeError("falha de teste")

# Sem "with": não corre o lifespan, por isso não precisa de BD nem de RabbitMQ.
client = TestClient(app, raise_server_exceptions=False)


def test_preflight_do_browser_e_aceite():
    r = client.options(
        "/api/dice/rolls",
        headers={
            "Origin": "http://localhost:8090",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "authorization,content-type",
        },
    )
    assert r.status_code == 200
    assert r.headers["access-control-allow-origin"] in ("*", "http://localhost:8090")
    assert "authorization" in r.headers["access-control-allow-headers"].lower()


def test_resposta_normal_leva_o_cabecalho_cors():
    r = client.get("/api/dice/rolls", headers={"Origin": "http://localhost:8090"})
    assert r.status_code == 401
    assert "access-control-allow-origin" in r.headers


def test_erro_inesperado_tambem_leva_cors():
    r = client.get("/api/dice/_teste_erro", headers={"Origin": "http://localhost:8090"})
    assert r.status_code == 500
    assert "access-control-allow-origin" in r.headers
    assert r.json()["message"]
