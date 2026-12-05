# Kyiv under angrep

En enkel sammenligning av to tidsperioder for EoR-verifiserte kartpunkter i Kyiv.

## Kjør lokalt

```bash
npm install
npm run dev
```

## Datakilde

Applikasjonen henter data direkte fra CIRs offentlige Eyes on Russia FeatureServer-lag og filtrerer på `Town_or_City = 'Kyiv'` samt kategoriene `Bombing or Explosion` og `Civilian Infrastructure Damage`.

Kilde: https://www.info-res.org/eyes-on-russia/maps/eyes-on-russia-map/

EoR-dataene er verifiserte, men ikke uttømmende. Ett kartpunkt er ikke nødvendigvis ett unikt angrep. Det offentlige laget har ingen eksplisitt gjenbrukslisens; appen viser data direkte og lagrer ikke en kopi av rådataene.

## GitHub Pages

Prosjektet publiseres på `https://johnsmithkyiv.github.io/impacts/`. Ved push til `main` bygger `.github/workflows/deploy.yml` appen og publiserer `dist` gjennom GitHub Pages.
