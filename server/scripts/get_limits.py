#!/usr/bin/env python3
import json
import os
import sys

ACESTEP_PATH = os.environ.get('ACESTEP_PATH', '/home/ambsd/Desktop/aceui/ACE-Step-1.5')
sys.path.insert(0, ACESTEP_PATH)

from acestep.gpu_config import get_gpu_config


def main():
    cfg = get_gpu_config()
    # Conservative estimates for real-world use (engine defaults are too optimistic)
    gb = cfg.gpu_memory_gb
    if gb <= 6:
        safe_dur_lm, safe_dur_nolm = 30, 60
    elif gb <= 8:
        safe_dur_lm, safe_dur_nolm = 60, 120
    elif gb <= 12:
        safe_dur_lm, safe_dur_nolm = 180, 240
    elif gb <= 16:
        safe_dur_lm, safe_dur_nolm = 300, 420
    else:
        safe_dur_lm, safe_dur_nolm = cfg.max_duration_with_lm, cfg.max_duration_without_lm

    print(json.dumps({
        "tier": cfg.tier,
        "gpu_memory_gb": gb,
        "max_duration_with_lm": safe_dur_lm,
        "max_duration_without_lm": safe_dur_nolm,
        "max_batch_size_with_lm": 1,
        "max_batch_size_without_lm": 1,
    }))


if __name__ == "__main__":
    main()
