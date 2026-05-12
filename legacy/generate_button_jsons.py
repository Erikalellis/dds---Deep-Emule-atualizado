import os
import json

BASE_ASSETS = "android/app/src/main/assets/skins"
CONSOLES = ["nes", "snes", "psx", "genesis", "gba", "n64", "neogeo"]
BUTTONS = ["a", "b", "x", "y", "start", "select", "l", "r", "l1", "r1", "l2", "r2", "up", "down", "left", "right"]

def generate():
    for console in CONSOLES:
        buttons_dir = os.path.join(BASE_ASSETS, console, "buttons")
        if not os.path.exists(buttons_dir):
            os.makedirs(buttons_dir)
        
        for btn in BUTTONS:
            path = os.path.join(buttons_dir, f"{btn}.json")
            if os.path.exists(path):
                continue
                
            data = {
                "buttonId": btn,
                "text": btn.upper(),
                "animation": "SCALE",
                "scale": 0.95
            }
            
            # Simple color differentiation
            if btn in ["a", "x"]:
                data["color"] = "#FF0000"
                data["pressedColor"] = "#8B0000"
            elif btn in ["b", "y"]:
                data["color"] = "#00FF00"
                data["pressedColor"] = "#006400"
            else:
                data["color"] = "#888888"
                data["pressedColor"] = "#444444"
                
            with open(path, "w") as f:
                json.dump(data, f, indent=2)
            print(f"Generated {path}")

if __name__ == "__main__":
    generate()
