/**
 * Devnet Bubblegum cNFT helpers for SolTip supporter badges.
 * Used by `scripts/create-badge-tree.ts` and the Next.js badge API route.
 */
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import {
  createTree,
  mintV1,
  mplBubblegum,
  parseLeafFromMintV1Transaction,
  TokenProgramVersion,
  TokenStandard,
} from '@metaplex-foundation/mpl-bubblegum';
import { mplToolbox } from '@metaplex-foundation/mpl-toolbox';
import {
  generateSigner,
  keypairIdentity,
  none,
  publicKey,
  some,
} from '@metaplex-foundation/umi';
import { fromWeb3JsKeypair } from '@metaplex-foundation/umi-web3js-adapters';
import { Keypair, PublicKey } from '@solana/web3.js';

export type BadgeMintInput = {
  rpcUrl: string;
  /** Wallet that created the tree (`treeCreator` in createTree); signs mintV1 as `treeCreatorOrDelegate`. */
  treeAuthority: Keypair;
  merkleTree: PublicKey;
  /** Wallet that receives the compressed NFT (Phantom / user pubkey). */
  leafOwner: PublicKey;
  name: string;
  symbol: string;
  metadataUri: string;
};

/** Metaplex sub-deps still ship a nested Umi 0.9 types tree under pnpm; widen for a single runtime Umi 1.2. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type BubblegumUmi = any;

export function createBadgeUmi(rpcUrl: string, treeAuthority: Keypair): BubblegumUmi {
  return createUmi(rpcUrl)
    .use(mplToolbox() as BubblegumUmi)
    .use(mplBubblegum() as BubblegumUmi)
    .use(keypairIdentity(fromWeb3JsKeypair(treeAuthority)));
}

/**
 * One-off devnet setup: creates SPL Account Compression merkle tree + Bubblegum tree config.
 * Fund `treeAuthority` with devnet SOL before running. Persist `merkleTree.publicKey` and reuse the same authority for mints.
 */
export async function createBadgeTreeOnDevnet(rpcUrl: string, treeAuthority: Keypair) {
  const umi = createBadgeUmi(rpcUrl, treeAuthority);
  const ux = umi as BubblegumUmi;
  const merkleTree = generateSigner(ux) as BubblegumUmi;
  const tx = await createTree(ux, {
    merkleTree,
    maxDepth: 14,
    maxBufferSize: 64,
    canopyDepth: 0,
    public: some(false),
  });
  const latest = await tx.setLatestBlockhash(ux);
  const { signature } = await latest.sendAndConfirm(ux, {
    send: { maxRetries: 5, preflightCommitment: 'processed' },
    confirm: { commitment: 'processed' },
  });
  return {
    signature: String(signature),
    merkleTree: merkleTree.publicKey.toString(),
    treeAuthority: treeAuthority.publicKey.toBase58(),
  };
}

export async function mintBadgeCompressedNft(input: BadgeMintInput) {
  const { rpcUrl, treeAuthority, merkleTree, leafOwner, name, symbol, metadataUri } =
    input;
  const umi = createBadgeUmi(rpcUrl, treeAuthority);
  const ux = umi as BubblegumUmi;
  const treePk = publicKey(merkleTree.toBase58());
  const ownerPk = publicKey(leafOwner.toBase58());
  const creatorPk = umi.identity.publicKey;

  const builder = mintV1(ux, {
    merkleTree: treePk as BubblegumUmi,
    leafOwner: ownerPk as BubblegumUmi,
    metadata: {
      name,
      symbol,
      uri: metadataUri,
      sellerFeeBasisPoints: 0,
      creators: [
        {
          address: creatorPk as BubblegumUmi,
          verified: false,
          share: 100,
        },
      ],
      collection: none(),
      uses: none(),
      editionNonce: none(),
      tokenStandard: some(TokenStandard.NonFungible),
      tokenProgramVersion: TokenProgramVersion.Original,
    },
  });
  const ready = await builder.setLatestBlockhash(ux);
  const { signature } = await ready.sendAndConfirm(ux, {
    send: { maxRetries: 5, preflightCommitment: 'processed' },
    confirm: { commitment: 'processed' },
  });

  let assetId: string | undefined;
  try {
    const leaf = await parseLeafFromMintV1Transaction(ux, signature);
    assetId = String(leaf.id);
  } catch {
    // Inner layout can differ by RPC; client can still resolve via signature + DAS.
  }

  return {
    signature: String(signature),
    merkleTree: merkleTree.toBase58(),
    leafOwner: leafOwner.toBase58(),
    assetId,
  };
}
