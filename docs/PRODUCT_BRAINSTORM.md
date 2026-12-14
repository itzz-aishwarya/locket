# Locket — Product Discovery

Status legend used throughout this document:

- **Confirmed** — approved by the product owner. Treated as a decision.
- **Suggestion** — proposed by the strategist, not yet approved.
- **Open** — unresolved question that needs a decision.
- **Rejected** — considered and set aside, with the reason.
- **Superseded** — was confirmed earlier, later changed. Kept for history.

Last updated: 2026-12-09 (Whole app confirmed landscape during Figma design of screen 1.)

---

## 1. Product Vision

**Confirmed (2026-12-09):**
Locket is a private cozy garden game for one small circle of friends. Every friend has their own avatar, house and garden in a soft 2D pastel pixel-art world. You grow things, sell them, buy more, and visit each other's gardens. A shared chat lives alongside the game.

Feel references shared by the owner on 2026-12-09: pastel top-down pixel farming games (Stardew-like, "girly"). Mood only, not final design.

## 2. Target Users

| Item | Status | Detail |
|---|---|---|
| Group size | Confirmed | One tight circle of 5–6 people. |
| Group type | Confirmed | Real-life close friends, not a network or community. |
| Membership | Confirmed | Invite-only. A person is in Locket only if the owner personally adds them. |
| Phones | Confirmed (fact) | 2–3 iPhones, 4 Android. Mixed group, so iPhone must be supported. |
| Availability | Confirmed (fact) | No regular shared online time. Friends may be on at any time. |

## 3. Confirmed Decisions

### Product

1. **One circle per Locket.** A Locket holds everyone. No "create another group" concept. (2026-11-16)
2. **Invite-only privacy.** Nobody outside the invited circle can see or join anything. (2026-11-16)
3. **Game is the core.** Chat is an additional feature around it. (2026-12-09)
4. **Group size is 5–6 people.** Design assumes a very small circle. (2026-11-16)
5. **No app store release.** Shared directly as APK and/or PWA. No money spent on distribution. (2026-12-09)
6. **The name stays Locket.** (2026-12-09)
7. **Your own garden is home; the locket is how you reach your friends.** The game always lands in your own garden. A locket button opens the locket over the garden; it opens to reveal the circle's avatars. Tap a friend to visit their garden; tap yourself (or Home while visiting) to go back to your garden. (2026-12-09, replaces "home screen is a locket")

### Game

8. **The game is a cozy 2D garden.** Not a shooter, platformer, puzzle or restaurant. (2026-12-09)
9. **Every player has their own house and garden.** (2026-12-09)
10. **House is exterior only, permanently.** The house is a backdrop. There is no interior to enter or furnish, in any version. (2026-12-09)
11. **Grow, sell, buy loop.** Plants grow over real-world time. Harvest is sold for in-game currency. Currency buys seeds and, later, decorations. (2026-12-09)
12. **One currency.** (2026-12-09)
13. **Real-world time only.** No in-game clock, calendar or seasons in Version 1. (2026-12-09)
14. **Two ways to move: tap-to-walk and a virtual joystick.** Tap a spot and the avatar walks there along a path around obstacles. Or drag the on-screen joystick (bottom-left) to walk in that direction, sliding along obstacles. (2026-12-09, replaces "tap-to-walk only, no joystick")
15. ~~Care actions are short graded mini-games.~~ Superseded 2026-12-09 by decision 40: there are no care mini-games in Version 1. Tapping a plant's bubble makes the avatar do the task herself.
16. **Friends can visit each other's gardens, look only.** You walk around their garden as your own avatar (tap-to-walk or joystick) while the friend's avatar stands still by her cottage door with a name tag. You see what is planted, the timers, and what is ready. Visitors cannot change anything in Version 1. Nobody needs to be online at the same time. (2026-12-09)
17. **Pixel-art visual style, pastel and cute.** (2026-12-09)

### Scope

18. **Photos are out of Version 1.** No photo sharing, no photo board, no albums, no memories. (2026-12-09)
19. **Chat is text and reactions only.** No images in chat in Version 1. (2026-12-09)
20. **Two leaderboards, weekly.** Coins earned and harvests completed, shown as two tabs on one screen with coins first. Both reset every Monday. (2026-12-09)
21. **Joining is by invite link.** The owner sends a link that installs or opens the app and adds the friend to the circle. The invite screen itself will be designed during the build (owner's call, 2026-12-09). (2026-12-09)
22. **Avatar creator: 8 hairstyles, 8 outfits and 6 eye styles, each recolourable.** Colour choice multiplies the variety without extra art. The style row scrolls sideways when there are more than 6. (2026-12-09, updated the same day from "5–6 base items per category")
    - **Hair:** Long, Pigtails, Curls (princess ringlets with a flower clip), Space buns, Side pony (with scrunchie), Bob (with bow), Braids (thick plaits over the shoulders with bows), Flower crown (soft waves with a crown of little flowers). Bun and Short were dropped.
    - **Outfits:** all frocks and skirts, no trousers. Frock, Berry frock (leaf collar, strawberry print), Petal dress (two tiers of petals), Sailor, Princess gown (floor length), Apron dress (heart pocket), Tutu (with tights and ribbon flats), Gingham (cherry brooch). Overalls, Hoodie, Jumpsuit, Skirt and Pinafore were dropped.
    - Fruit and flower details (leaves, strawberries, cherries, flower centres) keep fixed colours whatever outfit colour is chosen. Each piece marks its own loose parts for the wind flutter.
23. **The whole app is landscape.** Every screen, including avatar creator, locket home, shop, leaderboard, chat and invite. No rotating the phone between areas. (2026-12-09)
24. **Avatar categories are Skin, Hair, Eyes and Outfit.** Four only. Shoes are part of the outfit. Skin is colour-only, with no base items. (2026-12-09)
25. **The player's name is asked on its own screen**, right after loading and before the avatar creator. It can be changed later. (2026-12-09, replaces "name is set in the avatar creator")
26. **No shuffle / random-look button** in the avatar creator. (2026-12-09)
27. **The avatar faces the screen in the creator and when standing still.** While walking in the garden she turns toward the walking direction, left or right; facing left is the right-facing pose mirrored. The creator has no turning to see other sides. (2026-12-09, updated the same day: walking turns were added at the owner's request)
28. **Editing the avatar after first setup is in Version 1** (decision 54). (2026-12-09, upgraded the same day from nice-to-have)
29. **The UI is fully pixel-styled, in the pastel palette.** Panels, tabs, buttons and swatches use square-stepped pixel corners, chunky block shadows and a pixel font everywhere (like classic Mario-era game UI), not smooth rounded app styling. Pastel colours stay (decision 17). (2026-12-09)
30. **Avatar art style: detailed chibi pixel art**, matching the owner's reference (a fan-art pixel Princess Peach; style only, not the character). Big head about half the body height, large eyes with thick top lashes, highlight and two-tone iris, blush. Coloured outlines in a darker shade of each part's own colour, never black. Three to four shades per part with shadows shifted toward pink/plum, plus a hair shine. About 32×48 art pixels. Parts are drawn in shades of one colour so each can be recoloured by palette swap (decision 22). (2026-12-09)
31. **One visual system for the whole game.** One pixel grid: 1 art pixel = 4 screen pixels for the world, characters and UI. Outlines and UI borders are 1 art pixel (4 px). Every object, character part and UI colour comes from the same pastel bases and the same shading rule (highlight, base, plum-shifted shadow, darker coloured outline). Pixelify Sans is the only typeface, in sizes 12, 16, 20 and 28. Numbers are the exception: Pixelify's bold digits blur at these sizes (308 read as "30S"), so every number (coins, prices, counts, badges, totals, grow times such as 45m and 1h30) uses Locket's own boxy 3×5 pixel digits, drawn at 2, 3 or 4 screen pixels per pixel to match 12, 16 or 20 px text (owner's call, 2026-12-09). Every panel, tab, field, swatch and button uses the same notched 4 px border with a 4 px block-shadow step. Scenery is sized against the 48-art-pixel avatar (the fence is about waist-high). One exception, the owner's call: in the avatar creator the avatar alone is shown close-up at 6 screen pixels per art pixel, while the garden stays at 4 px exactly as on the other screens, so moving between screens feels smooth. (2026-12-09)
32. **First-run flow:** Loading screen → Name → Avatar creator (one screen, with top tabs Skin · Hair · Eyes · Outfit to switch freely, and a Confirm button) → Confirm goes straight to a short "Opening your locket…" loading screen (the "All set" dialog was removed at the owner's request, 2026-12-09) → straight into the game, landing in your own garden. A step-by-step version (one category per slide with Back / Next) was tried and rejected on 2026-12-09. (2026-12-09)
33. **Daily login gift.** A gift pops up the first time you arrive in your garden each day. It runs as a 7-day loop that repeats weekly. Missing a day never resets you; the streak pauses and continues where you left off. The very first Day 1 is a one-time 1000-coin welcome gift; in later weeks Day 1 is 100 coins. Coins from gifts do not count toward the weekly "coins earned" leaderboard. Days: 1 coins (1000 the first time, then 100) · 2 rose seeds ×3 · 3 150 coins · 4 strawberry seeds ×5 · 5 a decoration (rotates weekly: flower pot, lantern, bench…) · 6 200 coins · 7 a special seed (rotates weekly: golden rose, rainbow tulip, moon daisy) that grows a rare-looking crop and sells for more. Special seeds are a new item type. (2026-12-09)
34. **Garden top bar.** Top-left: your avatar button (opens your profile, decision 54), then coins. Top-right: Shop, Locket, Chat, Leaderboard, Invite (decision 45). Invite shows only for the owner, since only the owner adds people (decision 2). (2026-12-09)
35. **The garden is a top-down world bigger than the screen.** Zoomed out: the world and the avatar are drawn at 2 screen pixels per art pixel, so the avatar is small and much more garden is visible. Tap anywhere to walk, and the camera follows the avatar. Plots, the pond, the cottage and tree trunks are solid: the avatar walks around them (pathfinding) and stands beside a plot to tend it. The map holds the cottage with a path, a pond, trees, bushes, flowers, a fence round the edge, and drifting cloud shadows. A friend's garden uses the same map. (2026-12-09)
36. **Garden plots are unlocked one by one with coins.** Nine plots, each a hedged bed of 3×3 crop spots. Two are open at the start; the other seven are overgrown and locked behind a sign with a price, and are unlocked one at a time. Unlocking is a coin sink. Prices, in unlock order: 250 · 500 · 750 · 1000 · 1500 · 2000 · 3000. (2026-12-09)
37. **Locket portraits show the friend's name only.** No status line in Version 1. (2026-12-09)
38. **One plot grows one kind of plant.** You plant a whole plot with one seed type, and all 9 spots grow together through the same stages. Harvesting empties the plot so it can be replanted. (2026-12-09)
39. **No plot menus or dialogs: you tap the icon and the avatar does the job.** Each plot shows one floating icon bubble when it needs you: a water drop when thirsty, a ladybird when it has bugs, or a basket when it is ready to harvest. Tapping the bubble walks the avatar over and she does the task herself. An empty plot shows seed icons (rose, strawberry) above it only while the avatar stands beside it; tapping one plants it. A locked plot's sign walks her there and asks to confirm the coin spend. A friend's garden shows no bubbles. (2026-12-09, replaces the same day's plot card)
40. **Plants ask for care; you only act when asked, and the avatar does the work by hand.** Water appears only when a plant is thirsty, and sweeping only when bugs arrive (the ladybirds crawl over the plants). Plants never wait: the grow timer keeps running whether or not you help (owner's call, 2026-12-09). The avatar walks straight to the nearer side of the plot (left or right, along the walkable gap between plots), faces it, and works row by row from bottom to top with the tool in her fist. The tool comes out when she arrives and moves with her; she stays where she finished. The broom sweeps the soil and that row's bugs fly off. The watering can tips and pours, and the soil darkens as it gets wet. While she works, other taps and the joystick wait. (2026-12-09)
41. **Harvest goes into a basket shown in the top bar.** Harvesting is hands-on too: she holds a basket and picks row by row. Each crop pops up with "+1" and flies into the Shop button (decision 45), whose badge bumps and counts up. Basket items are sold at the shop for coins. Harvesting empties the plot for replanting. (2026-12-09)
42. **Version 1 plants.** Eight regular plants: Strawberry, Rose, Tomato, Onion, Blueberry, Grapes, Apple and Sunflower. Three special plants that only come from the Day 7 gift: Golden rose, Rainbow tulip and Moon daisy. Fruit, vegetables and flowers are drawn big and lush when ready, looking beautiful and tasty. That is the art priority for crops. (2026-12-09)
43. **New seed types are unlocked by buying them with coins** in the shop, once each. This is a second coin sink alongside plot unlocks. Some plants are open from the start. (2026-12-09)
44. **Plant economy.** One seed packet plants one whole plot (9 crops), and a full plot sells for about 5× the packet price (each crop ≈ packet × 5 ÷ 9). Each crop asks for help (water or bugs) once while it grows. (2026-12-09, sell prices raised the same day to the 5× rule)

| Plant | Unlock (one-time coins) | Seed packet | Sells each | Full plot ×9 | Profit | Grow time |
|---|---|---|---|---|---|---|
| Strawberry | Open from start | 30 | 17 | 153 | +123 | 1 min |
| Rose | Open from start | 60 | 33 | 297 | +237 | 2 min |
| Tomato | 200 | 90 | 50 | 450 | +360 | 3 min |
| Onion | 400 | 120 | 67 | 603 | +483 | 5 min |
| Blueberry | 800 | 180 | 100 | 900 | +720 | 7 min |
| Grapes | 1,500 | 270 | 150 | 1,350 | +1,080 | 10 min |
| Apple | 2,500 | 400 | 222 | 1,998 | +1,598 | 12 min |
| Sunflower | 4,000 | 600 | 333 | 2,997 | +2,397 | 15 min |
| Golden rose | Day 7 gift only | free | 150 | 1,350 | +1,350 | 5 min |
| Rainbow tulip | Day 7 gift only | free | 200 | 1,800 | +1,800 | 8 min |
| Moon daisy | Day 7 gift only | free | 350 | 3,150 | +3,150 | 15 min |

45. **Shop button on the right of the top bar.** The order is Shop · Locket · Chat · Leaderboard · Invite. A badge shows how many harvested crops are waiting to sell, and harvested crops fly into the Shop button. The shop is a pixel panel with three tabs: Sell (with Sell all and the coin burst), Seeds (buy packets; locked plants show their unlock price) and Decor (later). The seed icons above an empty plot show the packets you own with counts; with none, a cart bubble opens the shop. This replaces the top-left basket counter from decision 41. (2026-12-09)
46. **Plant look and life cycle.** Every plant has four stages: Seeds (a soil mound with seeds in the plant's colour) → Sprout (two leaves; onion gets thin shoots) → Growing (the plant's own shape: strawberry blossoms, a rose bud, tomatoes on a stake, an onion bulb peeking out, a blueberry bush, a vine on a trellis, an apple tree in blossom, a closed sunflower head) → Ready (big and juicy, spilling past its spot so a full plot looks lush). A thirsty plant goes pale with drooping leaves; a plant with bugs has ladybirds walking on it. Plant sprites are 24×32 art pixels on a 16×16 spot, with round shading, a shine highlight and coloured outlines like the rest of the game. Specials: golden roses sparkle, rainbow tulips come in three colours, and moon daisies have a soft glow. Confirmed from the plant sheet in the design canvas. (2026-12-09)
47. **Every growing plot shows a timer.** A small pixel chip under the bed counts down to harvest in real time (0:42 · 12:05 · 1h29m), using the plant's real grow time. It never pauses. When the crop is ripe the chip turns into a green "Ready!" and the plot sparkles. Friends' plots show their timers too. (2026-12-09)
48. **Seed packets are drawn as real packets.** A cream paper packet with a crimped top, a band in the plant's colour (rainbow stripes for the rainbow tulip) and a window showing that plant's ripe produce. Used wherever seeds appear: the daily gift, the shop's Seeds tab and the planting bubbles over an empty plot. (2026-12-09)
49. **The avatar works with her hands.** While sweeping, her front arm reaches and pulls back in step with the broom strokes (the bristles flick each stroke). While watering her arm stays stretched out holding the can. While harvesting it reaches in and back for each pick. (2026-12-09)
50. **Leaderboard screen.** Opened from the trophy button in the garden top bar, as a pixel panel over the dimmed garden. Header: trophy, "This week", tabs Coins · Harvests (coins first), a "Resets in 3d" chip and close. Left: a podium with the top 3 standing as full avatars on pixel blocks (gold, silver, bronze; 1st in the middle on the tallest block with a bobbing crown). Right: the whole circle ranked, each row with rank, face, name, a bar showing how close they are to the leader, and the total in pixel digits; your row is pink. Coins counts selling only (gift coins never count); Harvests counts plots harvested. Resets every Monday. (2026-12-09)
51. **The locket shows where you are.** When the locket is open, the portrait of the garden you are standing in gets a pink frame and a bobbing "You're here" pin: your own portrait at home, or the friend's portrait while visiting. (2026-12-09)
52. **Caring earns a bonus.** Plants ripen on time whether or not you help, but each plot you water or sweep yields +1 extra crop at harvest (10 instead of 9). The plot's timer chip shows a small pink "+1" once it is earned, and the bonus crop flies to the Shop with the last row. (2026-12-09)
53. **Group chat screen.** Opened from the chat button in the top bar (its unread badge clears once read), as a pixel panel over the dimmed garden. Header "Our circle" with everyone's faces. Messages show each person's avatar face, name and time; friends' bubbles are cream on the left, yours are pink on the right; the newest message stays at the bottom. Tap any bubble to pop up four pixel reactions (heart, star, laughing face, flower); reaction chips with counts sit under the bubble and yours are highlighted. A typing bar with a pink Send button sits at the bottom. No emoji in messages (they break the pixel look); reactions are pixel icons. (2026-12-09)
54. **Your profile is the avatar edit view.** An avatar button (your face in a pink frame) sits at the far left of the garden top bar, before the coins. Tapping it opens the avatar creator in edit mode, headed "Your profile · Looking good, <name>!", with a fifth tab, **Me**, first: Me · Skin · Hair · Eyes · Outfit. The Me tab holds your name (editable, shown to your circle; a blank name falls back to the previous one), switches for Music, Sound effects and "Tell me when plants are ready", and a stats line (harvests, plots unlocked, days in the circle). The look tabs work as in first-run. Save keeps everything; Cancel puts look, name and options back; both return to the garden. There is no separate profile dialog (owner's call, 2026-12-09). This answers where the name is changed later. (2026-12-09)
55. **Version 1 uses the generated pixel art from the mockups.** Avatar layers, plants, packets, tools, world and UI icons are re-exported from the generator scripts as sprite sheets. A commissioned polish pass can come later. Answers open question 3. (2026-12-09)
56. **Figma holds only the design tokens and UI kit.** The interactive design canvas and this document are the screen spec. There is no full screen rebuild in Figma. (2026-12-09)
57. **Landscape everywhere, without a "turn your phone" screen.** Installed on Android, the app is locked to landscape by its manifest. iPhone web apps cannot lock orientation, so whenever the screen is upright (phone held upright, or Rotation Lock on), the whole app is drawn turned 90°: hold the phone sideways with its top to the left and it reads as landscape. Taps on the game and the menus are mapped through the turn, and the layout is frozen while the keyboard is open. Answers open question 1. (2026-12-09)
58. **No plant takes longer than 15 minutes to grow.** Grow times were cut so a whole session can see harvests: 1, 2, 3, 5, 7, 10, 12 and 15 minutes from strawberry to sunflower; gift plants 5, 8 and 15 minutes. Prices and sell values stay the same. Crops already growing finish no later than they would if planted now (owner's call, 2026-12-09). (2026-12-09)
59. **The joystick is a dynamic thumbstick.** Touch anywhere on the left half of the garden, even on a plot or bubble: the stick appears under your thumb at once; drag to walk, and past the edge the base follows your thumb. Letting go hides it. A press that doesn't drag is still a tap-to-walk. At rest a faint stick bottom-left shows where it lives. This replaces the fixed bottom-left stick from decision 14 (owner's call, like Roblox). (2026-12-09)
60. **iPad and other taller screens fill the screen.** The stage keeps its 844 width and grows taller (up to 640) to match the screen, so nothing is letterboxed: the garden shows more ground, the top bar stays on top, the stick rests bottom-left, and menus and first-run screens sit in a 390-high band in the middle with sky and grass filling around them. Phones keep the 844 × 390 stage. (owner's request, 2026-12-09)

## Version 2 direction: a cozy hideout, not a garden game (2026-12-10)

61. **Locket becomes a private hideout app for the circle, like ZEPETO's home feel.** The garden is no longer the main screen. The app opens to a portrait home with your avatar at the top (tap to edit) and three sections in a bottom bar: **Heartbeat · Chat · Games**. The pixel style, avatars, circle, invite link and accounts carry over. (owner's call, 2026-12-10)
62. **Heartbeat is a shared polaroid feed.** Take or pick a photo, add a short caption, and it appears as a polaroid on the circle's shared board. Friends react with hearts and emoji. Photos stay until their owner deletes them. (owner's call, 2026-12-10)
63. **Chat has the group chat plus 1-to-1 chats, with text, photos and reactions.** One group chat with the whole circle and a private chat with each friend. The existing group chat moves here. (owner's call, 2026-12-10)
64. **Games is a library; the garden is its first game.** The garden keeps everything built so far (plots, shop, decor, visiting, leaderboard) and opens from the Games tab. More games are added to the library later. (owner's call, 2026-12-10)
65. **Portrait everywhere, the garden included.** The app shell (home, Heartbeat, Chat, Games) and the garden are portrait; nothing turns sideways. The garden is re-arranged for an upright screen: the cottage and pond at the top, the path beneath, the 3 × 3 plots filling the width, trees, a birdbath and a bench at the bottom, a top bar (Back, coins, Shop, Locket, leaderboard) and the thumbstick at the bottom-left; its menus slide up from the bottom as portrait panels. Mocked up from the game's real art on the design canvas (design/v2/gen_garden_portrait.py). Replaces "landscape everywhere" (decisions 23, 57) and the first V2 idea of turning the garden sideways. (owner's call, 2026-12-10)
66. **Your avatar is your profile picture everywhere.** A large avatar sits at the top of the home screen (tap to edit); avatar faces show in the chat list, chat bubbles and on the polaroids you post. (owner's call, 2026-12-10)
67. **Version 2 is designed before it is built.** The new portrait screens (home, Heartbeat, Chat list and conversation, Games library, posting a polaroid) are mocked up in the design canvas and approved by the owner before development. (owner's call, 2026-12-10)
68. **The app keeps the current avatar.** The home screen, profile, chat and polaroids use the same 32 × 48 pixel chibi as the garden, with the same items and creator. Three detailed app-avatar options were tried on the design canvas (a scaled-up detailed pixel avatar, a smooth vector chibi, and a chibi RPG sprite after the owner's reference); none replaces it for now. (owner's call, 2026-12-10)
69. **The chibi RPG sprite style is kept for new games.** A bigger chibi sprite (about 48 × 52 art px: a head ~60% of the sprite, hair in outlined pointy clumps with round puffs, dark outlines between parts, light from one side, tall sparkly eyes, front/side/back views with walk cycles) is the style for future games in the Games library: the same girl and look, drawn the way that game draws people. The default look is drawn in art/gen_avatar_rpg.py (LOOK=ref renders the reference's colours). (owner's call, 2026-12-10)
70. **The garden game is called Gardenville.** Its card in the Games tab is a poster: your own avatar standing in a sunny garden among ripe plants (sunflower, tomato, strawberry, rose, grapes, apple) with fruit, veg and flowers bobbing around and a big pixel "Gardenville" title, drawn live from the game's art (src/ui/shell/GardenPoster.tsx). (owner's call, 2026-12-10)
71. **A second game: "Wrap It Up!", a girly Shove It (Sokoban).** Push every gift box onto a heart in a pastel gift shop; push only, never pull, one gift at a time; unlimited undo and restart; swipe or d-pad. Drawn in the chibi RPG sprite style (decision 69) at 1 art px = 1 screen px, 44 px cells, boards at most 8 x 9 so they fit portrait. Design: the "Wrap It Up · gift game" page of the design canvas; art and levels in games/shove/.
72. **How levels are built.** Each level teaches one idea; levels live in games/shove/levels.txt (standard Sokoban text) and solve.py proves each one solvable and sets par (fewest moves). Stars: 1 for solving, 2 within par + 50%, 3 at par. Worlds of 10 levels (Gift shop, Bakery, Flower shop, Toy room, Moon garden); each world opens with stars; every 10th level is a tidy-up mixing the world's ideas.
73. **Playing with friends.** (a) Daily gift: one puzzle a day for the whole circle from a separate pool, fewest moves wins, result posted to the group chat. (b) Challenge: after a level, send it to a friend as a chat card ("Beat my 34 moves"). (c) Live race: 2 to 4 friends, same level at the same time over Supabase realtime, live progress bars, first to finish wins, rematch. (d) Co-op (two girls on one board) saved for World 4, Toy room. (owner's call, 2026-12-10: keep the name; solo, the Daily gift and challenges first, the live race second)
74. **Chat feels like a messaging app.** The newest conversation is at the top; each chat shows how many messages are new, the Chat tab and the app icon show the total; a new message plays the alert sound and drops a banner in the app (tap it to open that chat); and phones with alerts on get a notification for each new message, which opens that chat. (owner's call, 2026-12-10)
75. **Each world of Wrap It Up! has its own look and its own things to push.** Gift shop: gift boxes on pink and lilac. Bakery (butter): cakes, cupcakes, macarons, cookie jars. Flower shop (mint): potted tulips, roses, daisies, sunflowers. Toy room (sky blue): ABC blocks, teddies, beach balls, drums. Moon garden (night lilac): lanterns, star jars, crystals, glowing mushrooms. Hearts stay the target everywhere. Finishing every level of a world opens the next one (stars don't gate worlds; owner's call). (owner's call, 2026-12-10)
76. **Gardenville is quicker and more rewarding.** Tap to walk (the thumbstick is gone in portrait). One tap works a whole plot in about a second. When 2 or more plots want the same job, a "Harvest all", "Water all" or "Shoo all bugs" button does them in a row. A harvest replants the same seed by itself if you have a packet. Any seed you own can be planted from a picker. A garden level: harvests give XP (a 15th of what the plot sells for) and caring gives 5; level L starts at 20·L·(L−1) XP and pays 100 × L coins with a little celebration. (owner's call, 2026-12-10)
77. **Wrap It Up! has a circle leaderboard** (the trophy next to your stars): Stars (everyone's total stars and levels finished, all time) and Daily gifts (days won this week: fewest moves that day, the earlier finish breaks a tie). Server: `006_wrap_board.sql`. (owner's call, 2026-12-10)
78. **Four small games join the Games tab** (src/games/, each its own folder with META, Poster and Game): Dress-Up Day (a daily theme, style a copy of your look, the circle votes anonymously, yesterday's winner wears the crown; 010_dress_up.sql), Pastel Match (match-3 with a daily board shared by the circle and free play), Catch the Petals (catch petals and fruit in your basket, dodge bugs; weekly board) and Memory Locket (pairs solo in 3 sizes, or a live turn-based duel). Scores for the circle boards: 009_game_scores.sql. (owner's call, 2026-12-10)
79. **Two arcade games, designed first on the canvas ("Petal Dash & Sweet Rally" page).** Petal Dash (src/games/dash/, art games/dash/): a sideways Mario-style platformer played with the phone turned; your own avatar runs, jumps and floats through 4 worlds × 4 levels (Candy Clouds, Strawberry Fields, Teacup Town, Moonlit Garden; the 4th of each is the cranky storm-cloud boss), collecting hearts and 3 golden lockets per level, with gift blocks, a fairy wand (double jump) and an umbrella (float); stars for finishing, all lockets and par time. Sweet Rally (src/games/rally/, art games/rally/): an upright Out Run-style kart race on 4 tracks with 4 karts (strawberry, cupcake, swan, teacup), drifting with a boost, gift-box items (heart boost, bubble shield, bow peel), practice against computer racers or a live race with 2–4 circle friends over realtime; your avatar drives, seen from behind. (owner's call, 2026-12-10)
80. **Quick reactions in every live game** (src/ui/Reactions.tsx): the chat's four — heart, star, ha ha, flower — as a row of buttons; tapping one pops a bubble beside you on everyone's screen for a moment. In the Memory Locket duel, the Wrap It Up! live race (lobby and racing) and Play together (room and playing), and Sweet Rally (lobby and during a live race). Sent as a `react` message on each game's realtime channel. (owner's call, 2026-12-10)
81. **Live-room invites are tappable cards in Chat** (src/games/invite.ts): a message ending in [join:<game>:<room>] shows as a card with the game's poster and a Join button that opens that game straight into the room (Sweet Rally, Memory Locket; Wrap It Up! already had its own cards). No more reading a room code and finding the game yourself. (owner's call, 2026-12-10)
82. **Sweet Rally tuned gentle** after the owner found it hectic: top speed down about 18% (laps ~55–60 s), bends pull about 40% less, a wider shoulder before you count as on the grass, and grass holds you at 62% speed instead of 42%. Computer racers share the numbers, so races stay fair. (owner's call, 2026-12-10)
83. **Petal Dash: power-ups come down to you.** The owner found the wand unreachable; a check of every block showed all 12 power-ups were (they popped out of the block and floated a tile above it, four rows up). Now a popped wand/umbrella/life springs up, then falls and lands on the nearest solid below, usually the ground beside you. Verified 12/12 collectable by a plain jump, all 16 goals and 48 lockets still reachable. Lesson: test by playing, not just by reachability. (owner's call, 2026-12-10)
84. **Petal Dash made forgiving, found by playing.** A plain run-and-jump player (a bot driving the real game with enemies on) died in every one of the 12 levels, even the no-enemy tutorial: gaps of 6–21 tiles against a 5.3-tile jump, 0.08 s coyote time, 3 lives. Now: jump 410 and run 130 (a 6.3-tile jump), coyote 0.2 s, 5 life-hearts (max 6, one per 25 hearts), longer invulnerability; and meeting a bee at jump height counts as a stomp (bees bob exactly where you land, and were every remaining death). Same bot afterwards: 11 of 12 levels cleared; moon-3, the longest and hardest, falls to one bee you jump up into. All goals, lockets, power-ups and bosses re-verified. (owner's call, 2026-12-10)
85. **Sweet Rally made sportive, not just calm.** The owner found the gentle tuning dull: everything hung on the kart's base speed. Now the racing moments matter: a rocket start (hold DRIFT as the countdown hits GO; too early and it fizzles), slipstream (tuck in behind a rival for +12%, pull out to pass), heart boost 1.6× for 2.2 s, and drift boosts that grow with hold time and chain if you drift again within 2 s. Base speed unchanged so bends stay kind. In the sim a timed rocket start takes 2.3 s off lap 1 and lifts top speed to 687 vs a 600 limit. (owner's call, 2026-12-10)
86. **Pastel Match has levels.** The owner found the one 20-move game too hard (a good player reached 3 stars 2% of the time: the star thresholds came from random play). Now 20 levels in 4 worlds (Macaron Café, Candy Garden, Cupcake Tower, Rainbow Parlour), each with its own goal: score, collect a kind, make specials, make cascades, clear jelly. Stars from moves left. Move budgets were set by simulating 300 games per level with a greedy player and tuning until 19 of 20 sit at 55–99% clear with 3 stars earnable; the finale is a deliberate stretch at 39%. A 'drop cherries' goal exists in the engine but no level uses it: tested at 5–15% clear however it was placed or budgeted, because a 7-wide board gives too few chances to aim a cherry down. Daily sweets and Free play keep their score stars, re-set to 1200/1600/2200. Progress on the phone ('locket.match.v1'), total stars to the circle board as 'match_stars'. (owner's call, 2026-12-11)
87. **Game invites ask who to invite.** Hosting any live room (Sweet Rally, Memory Locket, Wrap It Up! race or play-together) opens a picker: the whole circle in the group chat, or one friend in your private chat, like Wrap It Up!'s Challenge already did. One shared InvitePicker (src/ui/InvitePicker.tsx); 'Invite again' in every lobby uses it too. (owner's call, 2026-12-11)
88. **Petal Dash levels rebuilt on Super Mario Bros.' design rules** after the owner found them samey (16 levels drawn from the same dozen chunks). Following SMB's "repetition, iteration, escalation": each world now has its own identity (1 ground and pits, 2 sky platforms and one-way ledges, 3 hazards with cover and bridges, 4 vertical climbs and pillars), and each world's three levels teach one idea, repeat it, then escalate it. New set pieces in the spirit of World 1-1: rising ledges that teach jump height (SMB's pipes), a block corridor with gift surprises, a pit with a floor under it for safe practice, a double-lemon pen, a hidden locket alcove, calm breathers between set pieces, and the big staircase before every goal. Verified: all 16 goals, 48 lockets, every heart and all 12 power-ups reachable; all bosses clear; a casual run-and-jump bot plays them through. (owner's call, 2026-12-11)
89. **Sweet Rally starts everyone on the same line** (the grid was two-by-two, so you could begin 4th before touching anything): all four karts level, spread across the road. The owner also asked about a landscape race; a landscape frame was rendered from the same scene and compared with the portrait one, and portrait was kept: a road receding into the distance wants height, and in landscape the road became a thin ribbon between wide empty verges with the kart under the buttons. (owner's call, 2026-12-11)
90. **Sweet Rally steers by tilting the phone, and gift boxes say what they gave.** The race stays portrait (the road needs the height to recede), and tilting the phone sideways steers: nothing past 3 degrees, full lock at 18, and the arrow buttons always override it. A small "Tilt: on" chip on the race screen turns it off (remembered), and on iPhones it asks once for the motion sensor. Picking up a gift box now flashes the item's name and what to do ("Heart boost! Press ITEM"), and the select screen's tips explain the three items (heart boost: speed; bubble shield: ignores a bump; bow peel: drops a slippery bow for the one behind). (owner's call, 2026-12-11)
91. **Petal Dash's creatures match their world.** Every world kept the bee, lemon and frog and the same storm cloud, so the worlds looked the same. Each world now has its own creatures in the same three roles (a flier at jump height, a walker, a hopper) so the verified levels play exactly as before, and its own boss with its own projectiles: Candy Clouds keeps the bee, lemon, frog and Cranky Cloud; Strawberry Fields has a housefly, a caterpillar, a grasshopper and the Grumpy Frog King (raining seeds, throwing strawberries); Teacup Town has a steam puff, a runaway teacup, a bouncing sugar cube and the Steamy Teapot (tea drops, sugar lumps); Moonlit Garden has a bat, a snail, a firefly and the Sleepy Moon (stars, moonbeams). One boss fight, four looks: the fight itself is unchanged. Art in games/dash/dash_foes.py. (owner's call, 2026-12-11)
92. **Boy avatars.** The avatar creator has a Girl / Boy switch (top right of the header, also when editing your profile). The body, skin tones, eyes and colour palettes are shared; a boy gets his own hair styles (Short, Spiky, Side part, Curly top, Mop, Cap) and outfits (Tee & shorts, Hoodie, Overalls, Striped tee, Polo, Jacket), with sneakers, and the accent colour (cap, drawstrings) is denim instead of a ribbon pink. Switching keeps the colours and starts the hair and outfit over, since the two sets' indices don't line up. Everything that draws a look (chat, garden, every game's hero, driver and cards) composes from the same layers, so a boy shows up everywhere at once; old looks without a body are girls. Art: art/gen_avatar2.py (boys section). (owner's call, 2026-12-11)
93. **The hideout's look follows the avatar: a boy gets a boy theme.** Picking Boy in the creator switches the whole app to a sky-blue, navy and mint palette (and back to pink for Girl), live while you choose, with the status bar to match; the Heartbeat heart becomes a star and the locket emblem takes the theme's colours. Done by moving every pink-tinted colour in the screens into CSS variables (--pink, --pink-light, --pink-dark, --pink-hot, --pink-mid, --pink-pale, --lilac*, --cream-2, --shade*, --muted*, --bg) with a boy block in styles.css, so each phone draws its own theme and nothing shared changes. Pixel-art content (game posters, Petal Dash worlds, Sweet Rally karts and tracks, Wrap It Up gifts, Pastel Match sweets, Gardenville) is still the pink set: the next step is a boy variant of each, game by game, same levels and physics so everything stays verified playable. (owner's call, 2026-12-11)
94. **Sweet Rally in the boy theme is Turbo Rally: same races, boy karts, boy tracks.** Four boy karts on the same sheet and frames as the girls' (Rocket racer, Monster truck, Formula racer, Dino buggy; drift sparks are stars, not hearts), so any race can mix them; your theme's four come first in the picker but all eight are open to everyone. The four tracks keep their laps and get a boy look each: Sakura Boulevard → Pine Canyon, Macaron Coast → Harbour Run, Rainbow Bridge → Neon Circuit, Starry Skyway → Comet Skyway (own skies, roadside props, road colours, a log gate and a neon gate), and the items become a supply crate, Turbo bolt, Force field and Oil slick (same sheet layout, same mechanics). The practice bots are a mixed circle of girls and boys on their own karts. **Multiplayer rule: your phone, your world; everyone's own kart.** Each phone draws the track, items, countdown and finish in its own theme, but every racer's real kart and avatar, so a boy's rocket shows up on a girl's Sakura road and her strawberry convertible on his canyon; her dropped bow is his oil slick. Invites name the game, not the track, since the two themes name tracks differently; the chat card and lobby then show it in the reader's theme. Driving into the scenery is judged on your own phone for your own kart, so differing roadsides can't desync a race. Art: games/rally/boy.py and boy_world.py; the generator writes a *_boy.png beside each sheet. (owner's call, 2026-12-11)
95. **Petal Dash in the boy theme is Rocket Dash: the same 16 levels in four boy worlds.** Candy Clouds → Sky Base (steel plates, hovering platforms, drones, robots and spring bots, the Thunder Cloud), Strawberry Fields → Jungle (deep grass over dark soil, logs and vines, the jungle creatures and the Frog King), Teacup Town → Pirate Cove (planks over sand, rafts and rope bridges, gulls, crabs and leaping fish, the Kraken in a pirate hat), Moonlit Garden → Night Forest (moss over night soil, black pines, bats, snails, fireflies, the Sleepy Moon). Hearts are stars, lockets gold coins, the wand a jetpack, the umbrella a glider, the gift block a '?' crate, the goal a checkered flag and checkpoints pennants; lives and boss health show as stars; the world map, poster and level names follow (Launch Pad, Robot Row, Plasma Pools…). The level maps, physics and verified playability are untouched: only which sheets load and which sprite names draw. Art: games/dash/dash_boy.py plugging into the same tile, prop, decor, background and sprite generators. (owner's call, 2026-12-14)
96. **The small games in the boy theme: same games, boy things.** Wrap It Up! becomes Cargo Crew (crates onto X marks in Cargo Bay, Pirate Hold, Jungle Camp, Robot Factory and Space Dock; the Daily crate), Pastel Match becomes Gem Blast (ruby, sapphire, emerald, topaz, amethyst and meteor over the same 20 levels in Crystal Cave, Lava Mine, Ice Vault and Star Forge; a prism for the rainbow, a boulder for the cherry, "Blast! Boom! Mega!"), Catch the Petals becomes Catch the Comets (comets, star bits and moon rocks, gems and bolts, a gold star, asteroids and UFOs, a steel bucket, a night sky over the moon's surface, lives as stars), Memory Locket becomes Memory Vault (rocket, robot, dino, planet, UFO, shark, skull, gem, bolt, gamepad, car and trophy cards behind a padlock; "Cool things"), and Dress-Up Day becomes Outfit Day (every day's theme reworded for a boy with the same colours and hints, so the circle still styles the same theme). Rules, levels, scores and boards are shared across themes: a boy's Daily crate is a girl's Daily gift. Gardenville stays as it is for now. (owner's call, 2026-12-14)
97. **One set of games for everyone, with all the worlds, and neutral names.** Two parallel themes felt like too much, so the girl and boy content became more content in the same games, for every player, whatever their avatar (the app's palette still follows the avatar): Star Dash (was Petal Dash) has eight worlds on a two-page map, Candy Clouds to Moonlit Garden then Sky Base, Jungle, Pirate Cove and Night Forest, with 16 new levels (verified: every goal, coin and star reachable; all four new bosses clear; a casual run-and-jump bot plays them through) — worlds 1-4 collect hearts and lockets, 5-8 stars and coins; Kart Rally (was Sweet Rally) has all eight karts and eight tracks, the four new ones (Pine Canyon, Harbour Run, Neon Circuit, Comet Skyway) with their own laps and crate items; Push It! (was Wrap It Up!) has ten worlds, gifts onto hearts then crates onto X marks; Pop Match (was Pastel Match) has eight worlds, sweets then gems, with the Daily alternating by day; Sky Catch (was Catch the Petals) picks a scene on the start panel, Meadow or Space; Pair Up (was Memory Locket) offers Cute things, Cool things and Friends' faces to everyone behind a star card back; Style Day (was Dress-Up Day) uses one neutral set of themes. Scores and boards carried over; new tracks and worlds get their own. (owner's call, 2026-12-14)
98. **A second wave of girl styles and colours.** The avatar creator now offers 16 hair styles (adding Ponytail, Wavy, Pixie, Half up, Top bun, Hime cut, Low pigtails, Curly bob), 18 outfits (adding Pinafore, Sundress, Kimono, Hoodie dress, Cardigan, Jumper dress, Party dress, Raincoat, Uniform, Pyjamas) and 18 colours each for hair, eyes and outfits (adding auburn, platinum, silver, teal, violet, coral hair; gold, lilac, mint, navy, ruby, copper eyes; red, navy, teal, coral, plum, snow outfits). Drawn procedurally in art/avatar_more.py with the same helpers, so every screen and game that composes a look gets them for free. (owner's call, 2026-12-14)

### Superseded

- ~~Photos are the heartbeat.~~ (Confirmed 2026-11-16, superseded by decisions 3 and 18.)
- ~~The player's name is set in the avatar creator.~~ (Confirmed 2026-12-09, superseded the same day by decisions 25 and 32.)
- ~~Home screen is a locket.~~ (Confirmed 2026-12-09, superseded the same day by the new decision 7: your own garden is home and the locket is opened from it.)

## 4. Open Questions

| # | Question | Raised | Notes |
|---|---|---|---|

## 5. Version 1 Features (confirmed scope)

| Feature | What it does |
|---|---|
| Locket (friends) | Opened from a locket button in your garden. A closed locket opens to show the circle's avatars. Tap a friend to visit their garden. Tap yourself to go home. |
| Daily gift | Pops up on the first garden visit each day. 7-day weekly loop, no reset for missed days. One-time 1000-coin welcome on the first Day 1, then coins, seeds, a decoration and a special seed on Day 7. Gift coins don't count on the leaderboard. |
| Invite | Owner sends a link. Opening it installs or opens Locket and adds the friend to the circle. |
| Avatar | Cute chibi character, front-facing when still and turning while walking. Categories: Skin (colour only), Hair, Eyes, Outfit (includes shoes). 5–6 base items per category, each recolourable. Made on one creator screen with tabs, after the name screen. Used in the game and as the chat face. |
| Garden | A top-down garden bigger than the screen, around your cottage. Tap-to-walk with a following camera. Nine plots of 3×3 crop spots: two open, seven unlocked one by one with coins. Plants ask for care with bubbles; harvest goes to the shop. |
| Crops | Eight regular plants and three gift-only specials (decision 42). Fast growing, from about a minute to a few hours (decision 44). New seed types are bought with coins (decision 43). |
| Plant care | No mini-games (decision 40). Plants ask for water or bug sweeping with a bubble; tapping it makes the avatar do the job by hand. Harvest is picked row by row. |
| Shop | Sell harvest for coins. Buy seeds. A few decorations for the garden. |
| Visiting | Walk around a friend's garden, see their plants and what is ready. Look only. |
| Weekly leaderboards | Two tabs: coins earned and harvests completed this week. Coins first. Reset every Monday. |
| Group chat | One shared chat for the circle. Text and reactions only. Avatar as the face. |

## 6. Rejected and Deferred Ideas

| Idea | Status and reason |
|---|---|
| Multiple friend groups / group spaces | Rejected 2026-11-16. One Locket holds one circle. |
| App store distribution | Rejected 2026-12-09. No store fees or review for a private app. |
| Shooter, Mario-style platformer, puzzle-only, restaurant as the core game | Rejected 2026-12-09. Highest build cost or no world for avatars to live in. Puzzle and cooking may return as side activities. |
| House interior | Rejected permanently 2026-12-09. Owner's call. |
| Photo sharing, photo board, albums, memories | Deferred 2026-12-09. Out of Version 1 entirely. |
| Visitors helping (watering, notes, gifts) | Deferred 2026-12-09. First candidate for Version 2. |
| Live same-session co-play | Deferred. Hardest technical piece and the group has no regular shared online time. |
| Animals, seasons, in-game clock, story, NPCs | Deferred. Large content multipliers. |
| Two currencies | Rejected 2026-12-09. One is enough for six friends. |
| Virtual joystick | Rejected 2026-12-09, then brought back the same day by the owner: it now sits alongside tap-to-walk (decision 14). |

## 7. Feature Dependencies

- Avatar comes before everything. It must exist before the garden, visiting or chat screens are designed.
- Garden, crops and timers come before the shop (nothing to sell without harvest), which comes before the leaderboard (nothing to rank without coins).
- Visiting depends on garden state being stored on the server, not only on the phone.
- Chat is independent of the game loop and can be built in parallel.
- Plant care (bubbles and the avatar's hands-on actions) sits on top of the basic grow timers, which must work first.
- The locket home screen depends on the friends list, which depends on invites.

## 8. Version 1 Definition (confirmed 2026-12-09)

**Minimum usable experience:** a friend installs Locket from an invite, makes an avatar, opens the locket and sees the circle, walks into their own garden, plants something and waters it when it asks, comes back hours later to harvest and sell it, buys more seeds, checks the leaderboard, visits a friend's garden to see what they're growing, and says something in the group chat.

**In:** locket home screen, avatar, garden with tap-to-walk, eight crops plus three gift-only specials with real-time growth, hands-on plant care, shop, decorations, look-only visiting, weekly leaderboard, group chat, invite flow.

**Out:** photos in any form, visitors helping, house interior, animals, seasons, cooking, puzzles, live co-play, story, NPCs.

## 9. Future Possibilities

- **Visitors helping:** water a friend's plants, leave a note, drop a gift at their door.
- **Pests and care depth:** flick bugs off plants, fertiliser or nutrients that improve the harvest. Owner's idea, same mini-game format.
- **Cooking:** turn harvest into dishes with the same mini-game format.
- **Images in chat**, then a photo board in the garden if the group wants it.
- **Animals or a pet** that friends can feed when they visit.
- **Seasonal events** tied to real dates (birthdays in the circle, holidays).
- **Shared community garden** that everyone tends together.
- **More decorations** and garden layout freedom.

## 10. Distribution Constraints (recorded 2026-12-09)

- **Android friends** can install an APK directly, with a one-time "unknown apps" warning. Updates are manual unless the app checks for new versions.
- **iPhone friends** cannot install an APK. Without a paid Apple developer account, the only free route is a PWA added to the home screen.
- **PWA on iPhone** works for a 2D game and chat, with limits: weaker notifications, no background activity, no reliable vibration or tilt. Mini-game gestures must stay to tap, swipe, drag and circle.
- **A server is required** for garden state, visiting, leaderboard and chat. It must be hosted on the internet, not on the owner's laptop. Free tiers exist but may sleep when idle.
- **Working conclusion (Suggestion):** build as a web app for everyone; optionally wrap as an APK for Android friends. Design for the web platform's limits from day one.

## 11. Design Process Notes

- Figma is for screens, layout, UI panels, flows and the avatar creator. Pixel-art tiles, sprites and crops are not made in Figma; they come from a pixel editor or an existing asset pack.
- Free and paid cozy pastel farming asset packs exist in exactly the reference style. Using one for Version 1 removes most of the art workload. Licence must be checked before use.
- Figma work for Locket uses the owner's separate Figma account, connected locally on this laptop, never the shared corporate connector.
- Planned first Figma screens, in order: loading, name, avatar creator (four steps), locket home screen, own garden (with tool bar), one care mini-game, shop, friend's garden (visiting), leaderboard, chat.
- 2026-12-09: the Figma Starter plan ran out of MCP tool calls during screen 1. Screens are now mocked as private web-page mockups for review, then rebuilt in Figma in one batch once approved. The mockups are for review only, not application code, and imply no technology choice.
- Figma file "Locket — V1 Design" (owner's drafts) holds the colour tokens, text styles, UI kit and the first avatar creator screens.

## 12. Animation Plan (agreed 2026-12-09)

**Who does what.** Design decides what moves and prototypes the key moments. The art phase draws the frames (pixel editor such as Aseprite, or an asset pack). Development builds the motion, paths, timing and triggers in code.

**Rules**

- Anything that moves is its own layer or sprite, never baked into a background image.
- Sprite animation is pixel-stepped: drawn frames at about 8–12 frames per second, and wind sway shown as drawn lean frames rather than smooth bending. Floating things (such as the hearts) glide smoothly along their paths (owner's call, 2026-12-09).
- Screen transitions are short, about 0.25–0.3 s.
- **Calm, never busy.** Only a few ambient things move at once, they move slowly, and they rest between movements. Hearts appear one at a time; two butterflies at most.
- **Wind physics.** One wind direction (left → right) drives everything: clouds drift with it, plants lean with it, and floating hearts drift slightly with it. A gust travels across the scene, reaching the left side first and the right side a moment later. Heavy things (trees) lean slowly and hold; light things (flowers) respond faster and flutter. After a gust, everything recoils 1 pixel the other way before settling, then rests until the next gust.
- Respect the phone's "reduce motion" setting: ambient motion stops and transitions become instant.

**What moves**

| Group | Item | Frames / behaviour |
|---|---|---|
| Ambient | Butterflies | 2-frame wing flap, wandering flight path |
| Ambient | Clouds | Slow sideways drift, wraps around |
| Ambient | Flowers, grass tufts | 2–3 frame gentle sway |
| Ambient | Sparkles | Twinkle on and off |
| Character | Avatar idle | Stands still and blinks every few seconds. Only loose parts move, 1 px with each wind gust: hair ends, braids, pigtail tails, bob curl flips, bun wisps, the short cut's top tuft; skirt and dress hems, the dress sash bow, hoodie drawstrings. Fitted parts (trousers, overalls, jumpsuit, bun, headband) stay still. No bob or breathing: at this pixel size any 1 px shift of the head or body reads as a twitch. |
| Character | Avatar walk | Turns left or right toward the walk direction (¾ pose, mirrored for left) with a gentle step bob; faces the screen again on stopping. Used for tap-to-walk and the joystick |
| UI | Screen change | Fade and small rise in |
| UI | Loading bar | Fills from empty in uneven pixel-chunk steps (about 3 s) while the message changes: Planting seeds… → Watering the flowers… → Polishing your locket… → Almost ready… → Ready!. At 100% the bar disappears and the start button pops in where it was. |
| UI | Buttons | Every enabled button sinks 1 art px into its block shadow while pressed, then pops back. Disabled buttons don't react. |
| UI | Coins added (gifts, selling) | A burst of pixel coins arcs into the coin counter one after another; the counter bumps as they land and the number counts up; a gold "+amount" floats up beside it and fades (about 2 s in total). |
| UI | Tabs, selection | Instant swap with a 1-frame pop |
| Key moment | Locket opening | The signature animation on the home screen. Prototype it when the home screen is designed. |
| Key moment | Plant care | Broom sweep with bugs flying off, can pouring with the soil darkening, harvest crops popping "+1" and flying to the Shop button |
| Key moment | Selling | Coin pop and the counter ticking up |
| Key moment | Crop growth | Stage change with a small sparkle |
| Ambient | Ripe plots | Ready-to-harvest plots twinkle: 4 little pixel stars per plot blink on, grow and fade one after another (about 3 s loop). Each ripe crop gives a 1-pixel plump hop every few seconds, rippling across the plot. Stops while harvesting. Also shows in friends' gardens. |

**Already in the mockup:** clouds drifting right with the wind; two butterflies with slow flapping wings; wind gusts every 8 seconds that sway the blossom tree, bushes and flowers (4 frames: still, lean, full lean, recoil), sweeping across the flowers from left to right; heart bubbles that float up from the grass one at a time, wobbling and drifting with the wind, then pop into a little burst; the sun glowing in the top-left sky (a calm 2-frame halo that slowly breathes, no rays; a busier beaming version was tried and felt unnatural); the avatar stands still and blinks every few seconds, and during each wind gust her loose hair (long hair ends, braids, pigtail tails, bob curls) and skirt or dress hems flutter 1 pixel with the wind, in step with the flowers beside her (bouncing, upper-body breathing and head-only breathing were all tried and rejected: they read as jumping, a hip twitch and a neck twitch); and screen fade-ins. These are previews only; the final animation is built in the game.

**Garden layers (back to front):** sky → sun → clouds → hills → blossom tree (sways) → fence and grass → flowers and bushes (sway) → hearts and butterflies → characters → UI.

## 13. Strategist Notes

- Real-time growth is the retention mechanic. It brings people back without anyone else being online.
- Look-only visiting plus a weekly leaderboard is the multiplayer for Version 1. It needs no live sync, which keeps the server simple. If the group feels visiting is too passive, "visitors helping" is the first thing to add.
- The avatar is the unifying element across game and chat.
- The reference images showed more than Version 1 needs. Keep the feel, cut the scope. That has now been done.
