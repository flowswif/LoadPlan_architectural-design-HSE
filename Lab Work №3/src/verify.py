import json
import tempfile
import threading
import unittest
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from database import Database
from main import create_server


class EstimateTest(unittest.TestCase):
    def test_browser_and_json_estimates(self):
        with tempfile.TemporaryDirectory() as directory:
            database = Database(Path(directory) / "test.sqlite3")
            database.setup(demo=True)
            with create_server(database, 0) as server:
                thread = threading.Thread(target=server.serve_forever, daemon=True)
                thread.start()
                try:
                    self.check_http(f"http://127.0.0.1:{server.server_port}", database)
                finally:
                    server.shutdown()
                    thread.join()

    def check_http(self, url, database):
        with urlopen(url, timeout=5) as response:
            self.assertIn('action="/estimates"', response.read().decode())

        form = Request(url + "/estimates", data=b"deviceType=phone&condition=worn")
        with urlopen(form, timeout=5) as response:
            self.assertEqual(response.status, 201)
            self.assertIn("6 500,00 ₽", response.read().decode())

        def post(data):
            request = Request(
                url + "/estimates", data=json.dumps(data).encode(),
                headers={"Content-Type": "application/json"},
            )
            with urlopen(request, timeout=5) as response:
                self.assertEqual(response.status, 201)
                return json.load(response)

        quote = post({"deviceType": "phone", "condition": "worn"})
        self.assertEqual((quote["amountKopecks"], quote["version"], quote["currency"]), (650000, 2, "RUB"))
        self.assertEqual(post({"deviceType": "phone", "condition": "broken"})["amountKopecks"], 0)

        for data, status in (
            ({"deviceType": "phone"}, 400),
            ({"deviceType": "tablet", "condition": "good"}, 404),
            ({"deviceType": "phone", "condition": "unknown"}, 404),
        ):
            with self.assertRaises(HTTPError) as error:
                post(data)
            self.assertEqual(error.exception.code, status)
            error.exception.close()

        database.query("UPDATE device_types SET archived = true WHERE code = ?", ("phone",))
        with self.assertRaises(HTTPError) as error:
            post({"deviceType": "phone", "condition": "worn"})
        self.assertEqual(error.exception.code, 404)
        error.exception.close()

        self.assertEqual(
            database.query("SELECT version, amount_kopecks FROM estimates WHERE id = ?", (quote["id"],)),
            [(2, 650000)],
        )
        self.assertEqual(database.query("SELECT count(*) FROM estimates"), [(3,)])


if __name__ == "__main__":
    unittest.main()
