"""Browser test: the Fragment block in the Aurora editor, in its own Plone.

Run with `uv run --frozen --extra test invoke e2e`; the test skips otherwise.

This lives outside `tests/` on purpose: that folder's conftest sets up the
unit test layers for the whole session, and their registry records and ZCML
leak into this layer's site, so a missing profile in the browser layer would
go unnoticed.
"""

from pathlib import Path

from plone.blicca.auroraeditor import e2e

from collective.fragmentsblock.testing import FRAGMENTSBLOCK_E2E_TESTING


class TestBrowser(e2e.BrowserScriptTestCase):
    layer = FRAGMENTSBLOCK_E2E_TESTING
    # The checkout's e2e/ folder.
    e2e_dir = Path(__file__).parents[4] / "e2e"

    def test_installed_blocks(self):
        self.run_script("installed-blocks.e2e.js", expect_blocks=("fragment",))
