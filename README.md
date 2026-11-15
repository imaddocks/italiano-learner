# Italiano Practice

Tap Quick practice to start a mixed round immediately. Open Read sentences to browse Italian examples, hide the English or start a sentence-only round. Vocabulary, phrases, verb tables and grammar are grouped under Reference. To practise a particular topic, filter the vocabulary or phrase list and choose Practise this list.

Use the sun or moon in the header to switch themes. After checking or revealing an answer in typed practice, or answering a multiple-choice question, press Enter to continue. The app saves your theme and missed answers in the current browser.

## Try it locally

Open index.html in your browser. To test offline support, serve the folder over HTTP on localhost or use the HTTPS GitHub Pages site. The offline cache becomes available after the first successful online load.

## Update the GitHub Pages app

Copy the seven files in this folder into the existing GitHub Pages publishing folder. Commit and push the changes to the branch configured in Settings → Pages. When deployment finishes, close any open tabs or home-screen windows for Italiano Practice, then reopen it online to pick up the new offline cache.

## Edit the study material

Edit data.js. A vocabulary item needs italian, english and category. The optional label is used for display and alternatives are accepted during typed practice.

```js
{ italian: "cane", label: "cane (m)", english: "dog", category: "Animals and nature" }
```

Phrases use the same fields. Verb entries include an infinitive, meaning, group, present forms, participles and auxiliary. Use A for avere and E for essere. Entries with context-dependent auxiliaries remain available in reference and are skipped in past-tense drills. Grammar entries have a title and body.

When publishing a future change to app code or study material, bump CACHE_NAME in service-worker.js so the offline files are refreshed together.

## Review and search

Save any revealed flashcard for later and open Saved flashcards from the home screen. Saved cards and missed answers have separate lists. Search under Reference looks through vocabulary, phrases, verbs and grammar. The streak counts consecutive correct answers during your current visit.
