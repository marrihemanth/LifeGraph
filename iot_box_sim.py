#!/usr/bin/env python3
"""
iot_box_sim.py  -  LifeGraph IoT Box Hardware Simulator
========================================================
Simulates the cryo-transport box sensor suite:
  - Container temperature  (2.0 - 4.0 C under nominal conditions)
  - Seal integrity         (True = intact)

Every 3 s the script POSTs telemetry to:
  POST http://localhost:8080/api/transit/telemetry

Every 10th tick a "cooling-failure" spike fires:
  Temperature -> 7.5 C  (triggers CRITICAL WARNING on the dashboard)

Press Ctrl-C to stop.
"""

import random
import time
import urllib.request
import urllib.error
import json

BACKEND_URL   = "http://localhost:8080/api/transit/telemetry"
POLL_INTERVAL = 3        # seconds between ticks
SPIKE_EVERY   = 10       # spike on every N-th tick
SPIKE_TEMP    = 7.5      # C - deliberate cooling-failure value
NOMINAL_MIN   = 2.0      # C
NOMINAL_MAX   = 4.0      # C


def post_telemetry(temperature, seal_intact):
    """Send a single telemetry reading to the backend."""
    payload = json.dumps({"temperature": temperature, "sealIntact": seal_intact}).encode()
    req = urllib.request.Request(
        BACKEND_URL,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=4) as resp:
            body = resp.read().decode()
            print("  -> Backend ACK: {}".format(body))
    except urllib.error.URLError as exc:
        print("  [WARN] Backend unreachable: {}".format(exc.reason))


def main():
    print("=" * 56)
    print("  LifeGraph IoT Box Simulator")
    print("  Target  : {}".format(BACKEND_URL))
    print("  Interval: every {}s  |  Spike: every {} ticks -> {}C".format(
        POLL_INTERVAL, SPIKE_EVERY, SPIKE_TEMP))
    print("  Press Ctrl-C to stop.")
    print("=" * 56)

    tick = 0

    while True:
        tick += 1
        is_spike    = (tick % SPIKE_EVERY == 0)
        temperature = SPIKE_TEMP if is_spike else round(random.uniform(NOMINAL_MIN, NOMINAL_MAX), 2)
        seal_intact = True  # extend here to randomly breach the seal

        status_tag = "[COOLING FAILURE SPIKE]" if is_spike else "[Nominal]"
        print("\n[Tick {:>4}]  {}".format(tick, status_tag))
        print("  Temperature : {:.2f} C".format(temperature))
        print("  Seal intact : {}".format(seal_intact))

        post_telemetry(temperature, seal_intact)
        time.sleep(POLL_INTERVAL)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\nSimulator stopped. Goodbye.")
