# Frontend / API integration (badges + creator PDAs)

This folder ships **drop-in** code for the separate Next.js app: Bubblegum **cNFT mint** on devnet and **`register_creator`** for Anchor `CreatorProfile` PDAs.

## 1. Compressed badge tree (one time, devnet)

From repo root (`soltip/`):

1. Pick or generate a funded devnet keypair (this becomes the tree authority and signs every `mintV1`).
2. Run:

```bash
set SOLANA_RPC_URL=https://api.devnet.solana.com
set BADGE_TREE_AUTHORITY_SECRET=[...paste json array from id.json...]
npx ts-node --transpile-only scripts/create-badge-tree.ts
```

Or use `SOLANA_TREE_AUTHORITY_PATH=C:\path\to\keypair.json` instead of `BADGE_TREE_AUTHORITY_SECRET`.

3. Copy the printed `merkleTree` value into server env as **`BADGE_MERKLE_TREE`**. Keep **`BADGE_TREE_AUTHORITY_SECRET`** on the server only (same keypair as the script).

## 2. Next.js `/api/badge`

Copy into your Next app:

- `integrations/nextjs/app/api/badge/route.ts` → `app/api/badge/route.ts`
- `integrations/lib/cnft-badge-mint.ts` → same relative path as in the import inside the route (simplest: mirror `lib/` at repo root next to `app/`).

If you mirror `integrations/lib` as `lib/cnft-badge-mint.ts` at the project root, change the route import to:

```ts
import { mintBadgeCompressedNft } from '@/lib/cnft-badge-mint';
```

(or your alias).

Server env:

| Variable | Purpose |
|----------|---------|
| `SOLANA_RPC_URL` | Devnet RPC |
| `BADGE_MERKLE_TREE` | Merkle tree pubkey from the script |
| `BADGE_TREE_AUTHORITY_SECRET` | JSON secret of tree creator |
| `BADGE_API_KEY` | Optional; if set, require `x-badge-api-key` header |

`POST` body JSON: `{ "leafOwner": "<user pubkey>", "name": "...", "metadataUri": "https://...", "symbol": "BADGE" }`.

Response includes `signature` and optional `assetId` when the RPC returns inner instructions Metaplex can parse.

## 3. On-chain creator registration

After off-chain signup succeeds, build a transaction that includes **`register_creator`** so `send_tip` can load the creator PDA.

- Copy `integrations/lib/register-creator.ts` and `integrations/idl/soltip.json` into the frontend (or import IDL from `../../soltip/target/idl/soltip.json` in dev).
- Call `appendRegisterCreatorInstruction(connection, wallet.publicKey, handle, tx)` before `sendTransaction`, or use `registerCreatorInstruction(program, handle)` if you already construct an Anchor `Program` with the connected wallet.

Keep **program id** in sync with `integrations/idl/soltip.json` (`address` field).
