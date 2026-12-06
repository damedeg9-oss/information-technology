
# PC Care - Application Design Settings

APP_NAME = "PC CARE"
APP_VERSION = "1.0.0"

# Application Colors
COLORS = {
    "primary": "#17365D",
    "secondary": "#2463A6",
    "success": "#198754",
    "danger": "#DC3545",
    "warning": "#FFC107",
    "background": "#EEF2F7",
    "white": "#FFFFFF",
    "text": "#212529",
    "sidebar": "#102A43"
}

# Font Settings
FONTS = {
    "heading": ("Arial", 22, "bold"),
    "subheading": ("Arial", 16, "bold"),
    "normal": ("Arial", 11),
    "button": ("Arial", 12, "bold")
}

# Window Settings
WINDOW = {
    "width": 1100,
    "height": 700,
    "minimum_width": 900,
    "minimum_height": 600
}

def get_color(name):
    return COLORS.get(name, "#000000")

def get_font(name):
    return FONTS.get(name, ("Arial", 11))

def get_window_size():
    return f"{WINDOW['width']}x{WINDOW['height']}"
