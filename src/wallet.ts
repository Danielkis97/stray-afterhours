import {
  createPublicClient,
  custom,
  getAddress,
  parseAbi,
  type Address,
  type EIP1193Provider,
} from "viem";
import { NFT_SPECIES, type Stray, type Species } from "./model";
export const COLLECTION: Address = "0xdf4E30CBbBE43Db34f0eB8f97F81A103C7EAF6a8";
export const CHAIN_ID = 4663;
const abi = parseAbi([
  "function balanceOf(address) view returns (uint256)",
  "function ownerOf(uint256) view returns (address)",
  "function tokenURI(uint256) view returns (string)",
]);
export type Provider = EIP1193Provider & {
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (
    event: string,
    listener: (...args: unknown[]) => void,
  ) => void;
  providers?: Provider[];
  isMetaMask?: boolean;
};
let discoveredMetaMask: Provider | undefined;
window.addEventListener("eip6963:announceProvider", ((event: CustomEvent<{info?:{rdns?:string};provider?:Provider}>)=>{
  if(event.detail?.info?.rdns==="io.metamask"&&typeof event.detail.provider?.request==="function") discoveredMetaMask=event.detail.provider;
}) as EventListener);
window.dispatchEvent(new Event("eip6963:requestProvider"));
export function provider(): Provider | undefined {
  const injected=(window as unknown as { ethereum?: Provider }).ethereum;
  return discoveredMetaMask ?? injected?.providers?.find((p:Provider)=>p.isMetaMask) ?? injected;
}
export function assetUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string") return;
  if (raw.startsWith("ipfs://"))
    return `https://ipfs.io/ipfs/${raw.slice(7).replace(/^ipfs\//, "")}`;
  try {
    const url = new URL(raw);
    if (url.protocol === "https:") return url.href;
  } catch {
    /* reject non-web schemes */
  }
}
export class StrayWallet {
  address: Address | null = null;
  private generation = 0;
  private connecting = false;
  private connectedProvider: Provider | undefined;
  private boundProvider: Provider | undefined;
  onChange: () => void = () => {};
  private changed = () => {
      this.generation++;
      this.address = null;
      this.onChange();
  };
  private accountsChanged = () => {if(!this.connecting)this.changed();};
  private bind(p:Provider){
    if(this.boundProvider===p)return;
    this.boundProvider?.removeListener?.("accountsChanged",this.accountsChanged);
    this.boundProvider?.removeListener?.("chainChanged",this.changed);
    this.boundProvider=p;
    p.on?.("accountsChanged",this.accountsChanged);
    p.on?.("chainChanged",this.changed);
  }
  constructor() {
    const p=provider();if(p)this.bind(p);
  }
  async connect() {
    const p = provider();
    if (!p)
      throw Error(
        "MetaMask was not found. Open this site in the MetaMask mobile browser, or install its browser extension.",
      );
    this.bind(p);
    this.connecting = true;
    try {
      const accounts = (await p.request({
        method: "eth_requestAccounts",
      })) as string[];
      if (!accounts[0])
        throw Error(
          "No account was shared. You can still play with a test Stray.",
        );
      const chain = await p.request({ method: "eth_chainId" });
      if (Number(chain) !== CHAIN_ID)
        throw Error(
          "Switch your wallet to Robinhood Chain (4663), then connect again.",
        );
      this.address = getAddress(accounts[0]);
      this.connectedProvider = p;
      this.generation++;
      return this.address;
    } finally {
      this.connecting = false;
    }
  }
  disconnect() {
    this.address = null;
    this.generation++;
    this.onChange();
  }
  cancelLookup() {
    this.generation++;
  }
  async owned(onProgress: (n: number) => void): Promise<Stray[]> {
    const p = this.connectedProvider,
      address = this.address,
      generation = this.generation;
    if (!p || !address) throw Error("Connect a wallet first.");
    const client = createPublicClient({ transport: custom(p) });
    const balance = Number(
      await client.readContract({
        address: COLLECTION,
        abi,
        functionName: "balanceOf",
        args: [address],
      }),
    );
    if (!balance) return [];
    const ids: bigint[] = [];
    // The deployed StrayNFT is not ERC721Enumerable. Its immutable ID range is 1–1888.
    // Bounded, read-only ownerOf calls work without a paid indexer or assumptions about mint order.
    for (let first = 1; first <= 1888 && ids.length < balance; first += 32) {
      if (this.generation !== generation)
        throw Error("Wallet changed. Connect again to load its Strays.");
      const batch = Array.from({ length: Math.min(32, 1889 - first) }, (_, i) =>
        BigInt(first + i),
      );
      const results = await Promise.allSettled(
        batch.map((tokenId) =>
          client.readContract({
            address: COLLECTION,
            abi,
            functionName: "ownerOf",
            args: [tokenId],
          }),
        ),
      );
      results.forEach((result, i) => {
        if (
          result.status === "fulfilled" &&
          result.value.toLowerCase() === address.toLowerCase()
        )
          ids.push(batch[i]);
      });
      onProgress(Math.min(1888, first + 31));
    }
    if (this.generation !== generation)
      throw Error("Wallet changed. Connect again.");
    if (ids.length !== balance)
      throw Error(
        "Ownership lookup was incomplete. Try again; no NFTs have been changed.",
      );
    const output: Stray[] = [];
    for (const tokenId of ids) {
      if (this.generation !== generation)
        throw Error("Wallet changed. Connect again.");
      let name = `Stray #${tokenId}`,
        image = "/strays/cat.webp",
        species: Species = "cat",
        nftSpecies = "unknown",
        playable = false;
      try {
        const uri = await client.readContract({
          address: COLLECTION,
          abi,
          functionName: "tokenURI",
          args: [tokenId],
        });
        let metadata: {
          name?: unknown;
          image?: unknown;
          attributes?: { trait_type?: string; value?: string }[];
        };
        if (uri.startsWith("data:application/json;base64,"))
          metadata = JSON.parse(atob(uri.split(",")[1]));
        else if (uri.startsWith("data:application/json,"))
          metadata = JSON.parse(
            decodeURIComponent(uri.split(",").slice(1).join(",")),
          );
        else {
          const url = assetUrl(uri);
          if (!url) throw Error("Unsupported metadata URI");
          const response = await fetch(url, {
            signal: AbortSignal.timeout(8000),
          });
          if (!response.ok) throw Error("Metadata unavailable");
          metadata = await response.json();
        }
        if (typeof metadata.name === "string")
          name = metadata.name.slice(0, 70);
        image = assetUrl(metadata.image) ?? image;
        const trait =
          metadata.attributes
            ?.find((a) => /species|type|animal/i.test(a.trait_type ?? ""))
            ?.value?.toLowerCase() ?? "";
        // Exact species match against all twelve; never fall back to a different playable species.
        const key = Object.keys(NFT_SPECIES).find((s) => trait === s) ?? Object.keys(NFT_SPECIES).find((s) => trait.includes(s));
        if (key) {
          nftSpecies = key;
          const mapped = NFT_SPECIES[key];
          if (mapped) { species = mapped; playable = true; }
        }
      } catch {
        /* Verified ownership remains valid when a metadata gateway is unavailable. */
      }
      output.push({
        id: `nft-${tokenId}`,
        tokenId,
        name,
        image,
        species,
        color:
          species === "frog"
            ? 0xb9ce65
            : species === "robot"
              ? 0x91b6cb
              : 0x9bcaa4,
        description: playable
          ? "Verified Stray Society NFT. Its species unlocks this class."
          : "Verified Stray Society NFT. This species has no playable class yet.",
        owned: true,
        nftSpecies,
        playable,
      });
    }
    if (this.generation !== generation)
      throw Error("Wallet changed. Connect again.");
    return output;
  }
}
