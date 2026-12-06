/* DISC-09 // Central Monetization & Support Config
 * Edit this single file to update wallets or activate Boosty / Ko-fi / DonationAlerts / Tribute.
 * Any external link left as "" is automatically hidden until configured.
 */
window.PS1_SUPPORT_CONFIG = {
  author: "its-mike-dev",
  archiveName: "DISC-09",
  tagline: "Free browser PS1 games. No ads, no tracking, no paywalls — kept alive by players.",

  crypto: [
    {
      id: "evm",
      label: "EVM",
      ticker: "ETH / USDC / USDT",
      networks: "Polygon, Base, Arbitrum, Ethereum, BSC",
      address: "0xD9BeB139E57F91c0851ce076aa109334de6116Eb",
      qrFile: "qr-evm.svg",
      uri: "ethereum:0xD9BeB139E57F91c0851ce076aa109334de6116Eb"
    },
    {
      id: "sol",
      label: "Solana",
      ticker: "SOL / USDC",
      networks: "Solana Mainnet",
      address: "6C8fA8g7x1P827MHWAPgfwzLo2iNZuTbfZeMXZP7Yyxr",
      qrFile: "qr-sol.svg",
      uri: "solana:6C8fA8g7x1P827MHWAPgfwzLo2iNZuTbfZeMXZP7Yyxr"
    },
    {
      id: "ton",
      label: "TON",
      ticker: "TON / USDT",
      networks: "The Open Network (TON)",
      address: "UQBL3qzU8fiUluYzR8ADwwUatQBySWobrqkPaP2bdlzguqvG",
      qrFile: "qr-ton.svg",
      uri: "ton://transfer/UQBL3qzU8fiUluYzR8ADwwUatQBySWobrqkPaP2bdlzguqvG"
    }
  ],

  /* Privacy-friendly analytics (optional). Leave "" to disable. No cookies. */
  analytics: { goatcounterCode: "ps1-disc", cloudflareToken: "" },

  /* Fill in any of these URLs and push — buttons appear automatically on the hub and in both games. */
  externalLinks: [
    { id: "boosty",         label: "Boosty",         note: "RUB / Card / Monthly", url: "" },
    { id: "kofi",           label: "Ko-fi",          note: "Card / PayPal",        url: "" },
    { id: "donationalerts", label: "DonationAlerts", note: "RUB / Card",           url: "" },
    { id: "tribute",        label: "Telegram Tribute", note: "Telegram / Stars",   url: "" }
  ]
};
