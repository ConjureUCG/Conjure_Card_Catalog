/* ---------- DICE LOOKS MADE IN THE DICE WORKSHOP (session 101) ----------
   The dice looks players can choose beside ConJure's own seven (cat_dice3d.js CJ_DICE): made in the Dice Workshop
   (Dice Workshop.html, built by tools/dice_workshop/make_workshop.py), whose "Save for the site" writes this whole file
   (the author: "I want to play around and add some new ones for people to choose from"). Each look is
     { key: its own name in the code (letters, digits and dashes), name: the name players see,
       base: the look of ConJure's it starts from ('default', 'glass', 'crystal', 'gilded', 'obsidian', 'prism',
             'voidstone', or another look here), look: its own values over that look's (the keys of a ConJure dice look,
             and sleeve, sleeveGrad, sleeveGlass and sleeveGlow: a card back's sleeve over the dice, tools/cjdice) }.
   They are listed after ConJure's, in this order. After them, the 3D table's counter dice as the workshop styles them
   (CJ_CTR_DICE, read by cat_ctrdice3d.js). */
var CJ_DICE_LOOKS = [
  {
    "key": "sleeve-lair",
    "name": "Lair Gem",
    "base": "glass",
    "look": {
      "sleeve": "lair",
      "sleeveGrad": "celestial"
    }
  },
  {
    "key": "sleeve-northern",
    "name": "Northern Lights",
    "base": "glass",
    "look": {
      "sleeve": "northern",
      "sleeveGrad": "aurora"
    }
  },
  {
    "key": "sleeve-molten",
    "name": "Molten Metal",
    "base": "glass",
    "look": {
      "sleeve": "molten",
      "sleeveGrad": "gold"
    }
  },
  {
    "key": "sleeve-phantom",
    "name": "Phantom Foil",
    "base": "glass",
    "look": {
      "sleeve": "phantom",
      "sleeveGrad": "arcane"
    }
  }
];
/* The 3D table's +1, -1, Color and Copy counters (cat_ctrdice3d.js) as the Dice Workshop's "Counter dice" styles them:
   in each part (plus, minus, copy, color, face, glass) only what differs from the counters' own. Empty: as they are. */
var CJ_CTR_DICE = {};
