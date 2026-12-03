# CLASS ROULETTE 3D — Las Vegas Edition

Applicazione web 3D interattiva in stile Las Vegas per l'estrazione casuale ed equa degli studenti di una classe su quattro date prestabilite (`11/12` – 4 slot, `14/12` – 6 slot, `18/12` – 4 slot, `21/12` – 6 slot), esclusivamente a scopo educativo e ricreativo.

## Deploy su Render (Static Site gratuito)

Il progetto include già [render.yaml](./render.yaml) e [.node-version](./.node-version) per il deploy immediato su **Render**:

### Opzione A — Blueprint automatico
1. Carica questo repository su GitHub.
2. Su Render vai su **New → Blueprint** e seleziona il repository.
3. Render rileverà automaticamente `render.yaml` (`Static Site`, gratuito) e pubblicherà l'app online su `https://<nome>.onrender.com`.

### Opzione B — Static Site manuale
1. Su Render vai su **New → Static Site** e collega il repository GitHub.
2. Imposta:
   - **Build Command**: `npm install --include=dev && npm run build`
   - **Publish Directory**: `dist`
3. In **Redirects/Rewrites**, aggiungi:
   - **Source**: `/*` → **Destination**: `/index.html` → **Action**: `Rewrite`

## Sviluppo locale

```bash
npm install
npm run dev
```
