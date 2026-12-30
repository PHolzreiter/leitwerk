# Zweite Hälfte von beta102test: „Vorheriges Spiel“ ablegen, keine doppelten Dateien, Mitspieler
import os, sys
os.environ["LW_HAELFTE"] = "2"
os.execv(sys.executable, [sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "beta102test.py"), *sys.argv[1:]])
