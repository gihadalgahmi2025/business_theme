"""Compiler tests without a Frappe bench; integration still needs a live site."""
import sys
import types
import unittest

class ValidationError(Exception):
    pass

fake = types.ModuleType("frappe")
fake._ = lambda message: message
def throw(message):
    raise ValidationError(message)
fake.throw = throw
sys.modules.setdefault("frappe", fake)
from business_theme.theme import compile_theme, normalize_theme

class CompilerTest(unittest.TestCase):
    def test_defaults_and_font_selection(self):
        p = compile_theme({"font_family": "Cairo", "heading_font_family": "Serif", "font_scale": "Large"})
        self.assertIn('Business Cairo', p['variables']['--bt-font'])
        self.assertIn('Georgia', p['variables']['--bt-heading-font'])
        self.assertEqual(p['variables']['--bt-type-scale'], '1.1')
        self.assertEqual(p['variables']['--bt-primary'], '#176b68')

    def test_all_sidebar_modes(self):
        for style, density in [('Minimal', 'Compact'), ('Glassmorphism', 'Compact'), ('Floating', 'Spacious'), ('Expanded', 'Spacious')]:
            with self.subTest(style=style):
                self.assertEqual(compile_theme({'sidebar_style':style,'sidebar_density':density})['sidebar_style'], style)

    def test_scoped_v16_selector(self):
        p = compile_theme({'custom_css':'.desk-sidebar { border-radius: 12px; }'})
        self.assertIn('body.bt-desk .body-sidebar{border-radius:12px;}',p['custom_css'])
        self.assertEqual(normalize_theme({'custom_css':'.desk-sidebar { border-radius:12px; }'})['custom_css'],'.desk-sidebar{border-radius:12px;}')

    def test_untrusted_inputs_rejected(self):
        for item in [{'font_family':'url(https://evil)'}, {'font_scale':'999'}, {'heading_font_family':'bad'}, {'primary_color':'red'}, {'custom_css':'@import url(https://example.com);'}, {'custom_css':'.widget{color:url(https://example.com)}'}, {'settings_json':{'widget_radius':33}}]:
            with self.subTest(item=item), self.assertRaises(ValidationError):
                compile_theme(item)

    def test_primary_contrast_foreground(self):
        for color, expected in [('#ffffff','#000000'),('#000000','#ffffff')]:
            self.assertEqual(compile_theme({'primary_color':color})['variables']['--bt-on-primary'],expected)

if __name__ == '__main__': unittest.main()
