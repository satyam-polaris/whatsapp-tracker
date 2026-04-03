/**
 * list-groups.js
 * Run this AFTER the bot has connected at least once (auth_session exists)
 * to find the JID of the group you want to monitor.
 *
 * Usage:  node list-groups.js
 * Then copy the JID into bot.js → CONFIG.TARGET_GROUP_JID
 */

const {
    default: makeWASocket,
    useMultiFileAuthState,
    fetchLatestBaileysVersion,
  } = require("@whiskeysockets/baileys");
  
  const path = require("path");
  const pino = require("pino");
  
  async function listGroups() {
    const { state, saveCreds } = await useMultiFileAuthState(
      path.join(__dirname, "auth_session")
    );
    const { version } = await fetchLatestBaileysVersion();
  
    const sock = makeWASocket({
      version,
      auth:   state,
      logger: pino({ level: "silent" }),
      printQRInTerminal: true,
    });
  
    sock.ev.on("creds.update", saveCreds);
  
    sock.ev.on("connection.update", async ({ connection }) => {
      if (connection === "open") {
        console.log("✅ Connected!\n");
        console.log("📋 Your WhatsApp Groups:\n");
        console.log("─".repeat(70));
  
        const groups = await sock.groupFetchAllParticipating();
        const sorted = Object.values(groups).sort((a, b) =>
          a.subject.localeCompare(b.subject)
        );
  
        sorted.forEach((group, idx) => {
          console.log(`${String(idx + 1).padStart(3)}. ${group.subject}`);
          console.log(`     JID: ${group.id}`);
          console.log(`     Members: ${group.participants.length}`);
          console.log();
        });
  
        console.log("─".repeat(70));
        console.log("\n📌 Copy the JID of your target group into bot.js → CONFIG.TARGET_GROUP_JID");
        process.exit(0);
      }
    });
  }
  
  listGroups().catch(console.error);