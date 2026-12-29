## Two themes

Light is the default. For dark, set the attribute on the root element:

```html
<html data-theme="dark">
```

The theme does not follow the device by itself. Your app sets the attribute, so your app decides: always light, a switch, or what the device asks for.

## Two fonts

The theme names two fonts, Inter for text and Space Grotesk for a product's name, and ships neither. Without them the page uses the device's own font, which is fine. To use them, load them the way your framework loads fonts.
