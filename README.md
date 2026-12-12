# CommsCord website

Serve this directory as static files to preview the site, including the animated homepage. For example, run `python -m http.server 8000 --bind 127.0.0.1` and open [http://127.0.0.1:8000](http://127.0.0.1:8000). The site uses plain HTML, shared CSS, and JavaScript.

The homepage describes the Android alpha. Add an alpha download or signup link when its destination is available. The privacy and terms pages use the app’s existing drafts and mark missing operator and contact information.

## Images

- `assets/android-live.png` and `assets/android-artwork.png` show the CommsCord Android alpha.
- `assets/commscord-icon.png` is the CommsCord app artwork.
- `assets/passenger-cabin.webp` and `assets/passenger-highway.webp` are the ImageGen artwork layers for the Passenger Seat animation in `hero.js`.
- `assets/road-at-dusk.jpg` was created with the built-in ImageGen tool and exported as JPEG for the web.

<details>
<summary>Road photo generation prompt</summary>

Use case: photorealistic-natural. Asset type: full-width landing-page hero background for CommsCord, an Android driving activity app. Cinematic editorial photograph from a low camera looking down a quiet two-lane mountain highway at blue hour in British Columbia. The road enters near bottom center-right, then bends gently right toward the horizon between forested mountain slopes. A small dark graphite hatchback is driving away far ahead on the right with restrained red tail lights; road markings, wet asphalt texture and the overcast sky look real. Put photographic detail and a cool silver-blue opening in the sky toward the right, and let the left 40% consist of dark tree-covered slope and dark foreground, where white headline copy will later overlay. Wide landscape composition, camera at road shoulder, natural dusk light, cool blue-gray mountains and deep evergreen foliage, moody but clearly readable with moderate detail. Edge-to-edge photograph, horizontal panoramic crop with important subject in the middle vertical band. No text, logos, UI, graphics, borders, people or visible license plate text.

</details>
