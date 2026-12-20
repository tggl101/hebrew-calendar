# Hebrew Calendar

The Hebrew date and the phase of the moon for any day, with the festivals and fasts, the weekly
Torah portion (Israel or the Diaspora), the molad, and the times of candle lighting, Havdalah and fasts for a
chosen city. Everything is calculated on the device: it works offline once loaded, and can be
installed as an application. Calendar files in the iCalendar (.ics) or CSV (.csv) format, such as
those downloaded from Hebcal.com, can be added and removed; they are kept only on the device.

**Open it:** https://tggl101.github.io/hebrew-calendar/

## Licences

### The site's own code

The HTML, CSS and JavaScript written for this site (`index.html`, `help.html`, `about.html`,
`cal.css`, `cal.js`, `app.js`, `shell.js`, `sw.js`) are licensed under the
**GNU General Public License, version 3** (see [LICENSE](LICENSE)).
Copyright © 2026 Dgo Bezer.

### Methods

| Calculation | Source |
|---|---|
| The fixed Hebrew calendar (molad and rules of postponement) | The traditional calendar rules, as set out in E. M. Reingold and N. Dershowitz, *Calendrical Calculations* |
| Phases of the moon | Jean Meeus, *Astronomical Algorithms*, 2nd ed. (1998), chapters 48 and 49 |
| Sunset, dawn and nightfall | The NOAA solar calculation (after Jean Meeus), with the coordinates, angles and rounding used by Hebcal.com |

### Code and data from others

| Used for | Source | Licence |
|---|---|---|
| Sunset, dawn and nightfall (`sunAt` in `cal.js`), ported step for step, with the sun's radius varying with its distance as on Hebcal.com | [@hebcal/noaa](https://github.com/hebcal/noaa), Hebcal, derived from the [KosherJava zmanim library](https://github.com/KosherJava/zmanim) by Eliyahu Hershfeld | GNU LGPL 2.1 |
| Rules for candle lighting, Havdalah and fasts (`times` in `app.js`) | [@hebcal/core](https://github.com/hebcal/hebcal-es6), Hebcal | GNU GPL 2.0 or later |
| Coordinates of the cities | [GeoNames](https://www.geonames.org/), as used by Hebcal.com | CC BY 4.0 |

### Fonts

See [fonts/LICENSES.txt](fonts/LICENSES.txt).

| Font | Licence |
|---|---|
| STIX Two Text | [SIL Open Font License 1.1](https://openfontlicense.org) |
| Frank Ruhl Libre | [SIL Open Font License 1.1](https://openfontlicense.org) |
| Taamey D (Ben Denckla; derived from Taamey Frank CLM by Yoram Gnat) | GNU GPL v2 with font-embedding exception |

## Thanks

The STIX Fonts Project, the Frank Ruhl Libre Project Authors, Ben Denckla and Yoram Gnat; Hebcal.com (Michael J. Radwin and contributors), Eliyahu Hershfeld and KosherJava, and GeoNames.
