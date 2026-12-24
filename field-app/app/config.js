/* SikaTrace Field configuration. Edit this file, then rebuild or re-upload the app. */
window.SK_CONFIG={
  /* Address of the SikaTrace messaging service (see server/). Example: 'wss://sikatrace-messaging.example.com'. Leave empty to set it inside the app (More, Messaging service). */
  server:'',
  /* Access code that staff enter once; must match SIKA_CODE on the server. */
  code:'2027',
  /* GoldBod command centre desk number (used for Call, WhatsApp and SMS). Empty = demonstration number. */
  commandPhone:'',
  /* Optional real numbers for the licensed companies, keyed by licence number, e.g. {'GB-AGG-0001':'+233 24 123 4567'} */
  phones:{},
  /* Show WhatsApp buttons (open WhatsApp with the number and message filled in). Set to false to hide them. */
  whatsapp:true,
  /* ICE servers for in-app voice calls. Add a TURN server for reliable calls on mobile networks. */
  ice:[{urls:'stun:stun.l.google.com:19302'}]
};
