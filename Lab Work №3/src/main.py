import argparse
import os
from functools import partial
from http.server import ThreadingHTTPServer

from catalog import CatalogService
from database import open_database
from estimate_controller import EstimateController
from estimate_repository import EstimateRepository


def create_server(database, port):
    repository = EstimateRepository(database)
    catalog = CatalogService(repository, repository)
    handler = partial(EstimateController, catalog=catalog)
    return ThreadingHTTPServer(("127.0.0.1", port), handler)


def main():
    parser = argparse.ArgumentParser(description="Сервис предварительной оценки")
    parser.add_argument("--demo", action="store_true", help="Добавить демонстрационные данные")
    args = parser.parse_args()
    database = open_database()
    database.setup(demo=args.demo)
    port = int(os.environ.get("PORT", "3000"))

    with create_server(database, port) as server:
        print(f"Форма оценки: http://127.0.0.1:{server.server_port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
