---
"@8gn1/plugin-markdown": patch
---

The address field of the link panel in `MarkdownEditor` is now a browser's address field (`type="url"`).

On an iPhone with iOS 18.2 it could begin an address with a capital letter, so `abc.de` became `Abc.de`. Nothing looks different, you add nothing, and what you may write there is as before: an address without `https://` is taken as it was.

The field is in no form, so a form of yours around the editor is sent as before, whatever the field holds. A style or a test of yours that picks the field by `input[type="text"]` no longer finds it: pick it by its name, "Address".
