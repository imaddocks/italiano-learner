# Italiano Practice

A mobile-first dark-mode Italian learning app that can be hosted on GitHub Pages.

## Files

- `index.html` - main page
- `styles.css` - dark mobile-first design
- `app.js` - app logic and practice modes
- `data.js` - vocabulary, phrases, verbs and grammar notes
- `manifest.json` and `service-worker.js` - offline support

## How to add more words

Open `data.js` and add a new item to `APP_DATA.vocabulary`:

```js
{ italian: "borsa", english: "bag", category: "Clothing" }
```

For phrases, add to `APP_DATA.phrases`:

```js
{ italian: "ho fame", english: "I’m hungry", category: "Daily Q&A" }
```

For verbs, copy an existing verb object in `APP_DATA.verbs` and change the forms.

## Hosting on GitHub Pages

1. Create a new GitHub repository.
2. Upload all files in this folder.
3. Go to Settings > Pages.
4. Under Branch, choose `main` and `/root`.
5. Save.
6. Open the GitHub Pages link on your phone.
7. After the first visit, the app should work offline.

