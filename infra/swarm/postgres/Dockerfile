# PostgreSQL 17 com Patroni: cada nó do cluster corre esta imagem. O Patroni guarda o estado do
# cluster no etcd, elege o primário e, se ele falhar, promove uma réplica (failover automático).
FROM postgres:17
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 python3-venv \
 && python3 -m venv /opt/patroni \
 && /opt/patroni/bin/pip install --no-cache-dir 'patroni[etcd3]==4.0.6' 'psycopg[binary]==3.2.*' \
 && apt-get purge -y --auto-remove && rm -rf /var/lib/apt/lists/*
COPY patroni.yml /etc/patroni/patroni.yml
COPY post-bootstrap.sh /etc/patroni/post-bootstrap.sh
RUN chmod 755 /etc/patroni/post-bootstrap.sh && mkdir -p /var/lib/postgresql/data && chown -R postgres:postgres /var/lib/postgresql
USER postgres
EXPOSE 5432 8008
# /liveness responde 200 enquanto o Patroni estiver vivo, mesmo durante a cópia inicial de uma réplica
HEALTHCHECK --interval=10s --timeout=3s --retries=3 CMD python3 -c "import urllib.request; urllib.request.urlopen('http://localhost:8008/liveness')" || exit 1
ENTRYPOINT ["/opt/patroni/bin/patroni", "/etc/patroni/patroni.yml"]
