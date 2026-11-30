# Lokale server voor het spel en de testbank: geen automatisch herladen, en de browser bewaart niets
# (Cache-Control: no-store), zodat een gewone verversing (F5) altijd de nieuwste bestanden laat zien.
# Starten vanuit de spelmap:  python tools/lokaal/server.py   ->  http://127.0.0.1:8080
# Het logboek toont alleen verzoeken van een echte browser (niet die van de onzichtbare testbrowsers).
import http.server, sys


class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def log_message(self, f, *a):
        if "Headless" in self.headers.get("User-Agent", "Headless"):
            return
        sys.stderr.write(self.log_date_time_string() + " " + (f % a) + "\n")
        sys.stderr.flush()


class S(http.server.ThreadingHTTPServer):
    request_queue_size = 256   # het spel vraagt honderden bestanden tegelijk; met de standaard (5) weigerde hij verbindingen als meerdere browsers laadden
    daemon_threads = True


# Tweede argument "wifi": ook bereikbaar voor andere toestellen in het eigen netwerk (telefoon), op http://<ip van deze pc>:8080
adres = "0.0.0.0" if len(sys.argv) > 2 and sys.argv[2] == "wifi" else "127.0.0.1"
S((adres, int(sys.argv[1]) if len(sys.argv) > 1 else 8080), H).serve_forever()
