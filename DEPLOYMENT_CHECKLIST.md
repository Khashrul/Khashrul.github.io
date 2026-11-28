# Deployment checklist

The site is static HTML, CSS and JavaScript, served by GitHub Pages at https://khashrul.github.io/ from the `main` branch. There is no build step.

## Before each deploy

- [ ] **Logo permissions.** The first line of `index.html` sets which project logos are shown:
      `<html lang="en" data-logos="zcommerz idcol othership">`.
      Remove a name to fall back to its number badge (for example, if a client asks).
- [ ] **Contact form endpoint.** In `index.html`, `#contact-form` has
      `action` and `data-endpoint` set to `[CONTACT_API_URL]`. Replace both with the
      deployed endpoint (for example `https://api.khashrul.dev/contact.php`); see
      `_contact-api/README.md`. Until then the form opens the visitor's email app.
      After deploying, send yourself a test message.
- [ ] **Facts are current.** Commit counts, module counts and dates in the case studies
      (Work section) and the hero stats.
- [ ] **Links work.** zcommerz.com, drs.idcol.org, hwms.othership.com, LinkedIn and GitHub.
- [ ] **Both themes.** Check light and dark (toggle in the header) on desktop and phone.
- [ ] **No sensitive data.** No credentials, internal URLs, customer data or real identifiers
      anywhere in the page or in `assets/`.

## Files

| Path | Purpose |
|---|---|
| `index.html` | The page, including the inline icon sprite and structured data |
| `styles.css` | All styles; light and dark tokens at the top |
| `script.js` | Theme toggle, menu, case-study tabs, toolkit filter, copy email |
| `404.html` | Not-found page (GitHub Pages serves it automatically) |
| `assets/logos/` | Project marks, self-hosted |
| `assets/profile-*.webp` | Optimised portraits; `profile.png` is the fallback and social image |

## After deploying

- [ ] Open https://khashrul.github.io/ and a missing URL (for example `/nope`) to check the 404 page.
- [ ] Test a social preview (LinkedIn Post Inspector) so the title, description and photo show.
- [ ] Submit `sitemap.xml` in Google Search Console if the site isn't indexed yet.

## Credits

Technology logos: Simple Icons (CC0) and Devicon (MIT). Project logos belong to their owners.
