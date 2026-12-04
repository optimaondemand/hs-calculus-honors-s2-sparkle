# SPEC: Calculus Honors Spring sparkle generator

Pages are generated, never hand-edited. `python tools/sparkle.py build <name>|all-<module>` and `check <name>|all-<module>`.

- **Inputs:** the old page (`optimaondemand/hs-calculus-honors`, read over `gh api`, cached in `tools/cache`, not committed) and `tools/src/<name>.json` (hand-authored: `clips` = Dr. Usborne narration steps, each with `say` (spoken words, numbers spelled out) and `show` (stage visual, TeX), `ask` = "Ask Dr. Usborne" notes; the map's source also lists the four lesson file names).
- **Shell:** `tools/template/` (`head.html` CSS, `engine.js`, `vo.js`, `usb.json`) derived from the pilot lesson by `tools/make_template.py`. Same engine as the pilot: tabs, narration card (timer mode until audio is wired), predictions and Try Its as `.mcq`, written-answer boxes (`textarea.jbox`), calculator and Ask drawers.
- **Page layout:** hero (kicker, title, focus question, objectives) / one tab per Part / Wrap-Up tab. Part panels: Today's Focus and materials (Part 1 only), narration card where the source has a clip for that part, the old Part text in order (Quick Check-in becomes "Make a Prediction", widget rows become numbered "Try It" blocks, callouts become `.aside`, Try-it-first becomes `details.tryit`, "Convince a classmate" gets a written-answer box).
- **Math:** TeX kept verbatim and typeset by MathJax 3 (CDN), a deliberate departure from the pilot's hand-built HTML math so every formula stays identical to the old page.
- **Fidelity:** `check` requires the multiset of TeX strings and every word of the old page (chrome words excepted) to survive, including quick-check and try-it feedback text.
- **Guard:** each generated page carries a marker comment with a hash of its body; the builder refuses to overwrite a page that lacks it or no longer matches (`--force` overrides).
- **Audio (later sessions):** clip ids are `<page key>-<slug>` (e.g. `calch-9-01-tangent`); audio at `audio/<clip id>.mp3`; `page-assets` takes `{audio, words}` per clip id once generated.
- **Not yet built:** weekly problem sets, quizzes and Challenges as HTML pages (Sessions 2 to 8, per decision D1), narration audio (S10 to S13).
