# Kyiv under angrep

En enkel sammenligning av to tidsperioder for EoR-verifiserte kartpunkter i Kyiv.

## Kjør lokalt

```bash
npm install
npm run dev
```

## Datakilde

Begge sidene henter data direkte fra CIRs offentlige Eyes on Russia FeatureServer-lag og filtrerer på kategoriene `Bombing or Explosion` og `Civilian Infrastructure Damage`. Periodesammenligningen bruker `Kyiv` som byfelt. Bysammenligningen bruker byfeltet for de to valgte byene, med kjente stavemåter i kilden.

Kilde: https://www.info-res.org/eyes-on-russia/maps/eyes-on-russia-map/

EoR-dataene er verifiserte, men ikke uttømmende. Ett kartpunkt er ikke nødvendigvis ett unikt angrep. Det offentlige laget har ingen eksplisitt gjenbrukslisens; appen viser data direkte og lagrer ikke en kopi av rådataene.

## GitHub Pages

- [Sammenlign to perioder i Kyiv](https://johnsmithkyiv.github.io/impacts/)
- [Sammenlign to byer i samme periode](https://johnsmithkyiv.github.io/impacts/compare/)

Ved push til `main` bygger `.github/workflows/deploy.yml` appen og publiserer begge sidene fra `dist` gjennom GitHub Pages.
