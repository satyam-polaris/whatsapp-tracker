/**
 * WhatsApp Issue Tracker Bot
 * Uses Baileys (unofficial WA Web API) to listen to a group
 * and log all messages starting with "#issue" into an Excel file.
 *
 * HOW IT WORKS:
 *  1. Run: node bot.js
 *  2. Scan the QR code with your WhatsApp
 *  3. Bot stays connected 24/7 — no browser needed after this
 *  4. Any group message starting with "#issue" is saved to issues_tracker.xlsx
 */

const QRCode = require('qrcode')

const {
    default: makeWASocket,
    DisconnectReason,
    useMultiFileAuthState,
    fetchLatestBaileysVersion,
    isJidGroup,
  } = require("@whiskeysockets/baileys");
  
  const ExcelJS  = require("exceljs");
  const path     = require("path");
  const pino     = require("pino");
  
  // ─── CONFIG ────────────────────────────────────────────────────────────────
  const CONFIG = {
    // Leave empty "" to capture from ALL groups, or paste a group JID like:
    // "120363XXXXXXXXXX@g.us"
    // Run node list-groups.js after scanning QR to find your group JID
    TARGET_GROUP_JID: "120363417655602011@g.us",
  
    EXCEL_FILE: path.join(__dirname, "issues_tracker.xlsx"),
    SESSION_DIR: path.join(__dirname, "auth_session"),
    TRIGGER_PREFIX: "#issue",   // case-insensitive match
    RECONNECT_DELAY_MS: 5000,
  };
  // ───────────────────────────────────────────────────────────────────────────
  
  // ─── EXCEL HELPERS ─────────────────────────────────────────────────────────
  async function getOrCreateWorkbook() {
    const wb = new ExcelJS.Workbook();
    try {
      await wb.xlsx.readFile(CONFIG.EXCEL_FILE);
    } catch {
      // File doesn't exist yet — bootstrap it
      const ws = wb.addWorksheet("Issues Log");
      const headers = [
        { header: "S.No",        key: "sno",        width: 6  },
        { header: "Date",        key: "date",        width: 14 },
        { header: "Time",        key: "time",        width: 10 },
        { header: "Reported By", key: "reporter",    width: 20 },
        { header: "Group Name",  key: "group",       width: 22 },
        { header: "Issue",       key: "issue",       width: 55 },
        { header: "Status",      key: "status",      width: 14 },
        { header: "Resolved On", key: "resolvedOn",  width: 16 },
        { header: "Remarks",     key: "remarks",     width: 30 },
      ];
      ws.columns = headers;
      ws.getRow(1).font   = { bold: true, color: { argb: "FFFFFFFF" }, name: "Arial", size: 11 };
      ws.getRow(1).fill   = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F3864" } };
      ws.getRow(1).height = 25;
      ws.getRow(1).alignment = { vertical: "middle", horizontal: "center" };
      await wb.xlsx.writeFile(CONFIG.EXCEL_FILE);
      console.log("📄 Created new issues_tracker.xlsx");
    }
    return wb;
  }
  
  async function appendIssueToExcel({ reporter, groupName, message, timestamp }) {
    const wb = await getOrCreateWorkbook();
    const ws = wb.getWorksheet("Issues Log") || wb.addWorksheet("Issues Log");
  
    const lastRow  = ws.lastRow ? ws.lastRow.number : 1;
    const nextRow  = lastRow + 1;
    const sno      = lastRow; // header is row 1, so last data row number = count
    const date     = timestamp.toLocaleDateString("en-IN", { year: "numeric", month: "2-digit", day: "2-digit" });
    const time     = timestamp.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
    const isAltRow = nextRow % 2 === 0;
  
    const row = ws.getRow(nextRow);
    row.values = [sno, date, time, reporter, groupName, message, "Open", "", ""];
  
    // Alternate row shading
    const bg = isAltRow ? "FFEBF0FA" : "FFFFFFFF";
    row.eachCell({ includeEmpty: true }, (cell, colNum) => {
      cell.font      = { name: "Arial", size: 10 };
      cell.fill      = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
      cell.alignment = { vertical: "middle", wrapText: colNum === 6 };
      cell.border    = {
        top:    { style: "thin", color: { argb: "FFBDD0E9" } },
        bottom: { style: "thin", color: { argb: "FFBDD0E9" } },
        left:   { style: "thin", color: { argb: "FFBDD0E9" } },
        right:  { style: "thin", color: { argb: "FFBDD0E9" } },
      };
    });
  
    // Status cell — red bold for "Open"
    const statusCell = row.getCell(7);
    statusCell.font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFF0000" } };
    statusCell.alignment = { horizontal: "center", vertical: "middle" };
  
    // S.No centered
    row.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
  
    row.commit();
    await wb.xlsx.writeFile(CONFIG.EXCEL_FILE);
    console.log(`✅ Issue #${sno} saved — "${message.substring(0, 60)}..."`);
  }
  // ───────────────────────────────────────────────────────────────────────────
  
  // ─── BOT CORE ──────────────────────────────────────────────────────────────
  async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState(CONFIG.SESSION_DIR);
    const { version }          = await fetchLatestBaileysVersion();

    

  
    const sock = makeWASocket({
      version,
      auth:   state,
      logger: pino({ level: "silent" }), // change to "debug" for verbose logs
      printQRInTerminal: true,           // shows QR code in terminal
      browser: ["Issue Tracker Bot", "Chrome", "1.0.0"],
    });
    sock.ev.on('connection.update', async (update) => {
        const {connection, lastDisconnect, qr } = update
        // on a qr event, the connection and lastDisconnect fields will be empty
      
        // In prod, send this string to your frontend then generate the QR there
        if (qr) {
          // as an example, this prints the qr code to the terminal
          console.log(await QRCode.toString(qr, {type:'terminal'}))
        }
      })
  
    // Save session creds whenever they update (keeps you logged in)
    sock.ev.on("creds.update", saveCreds);
  
    // ── Connection state handler ──────────────────────────────────────────
    sock.ev.on("connection.update", ({ connection, lastDisconnect, qr }) => {
      if (qr) {
        console.log("\n📱 Scan the QR code above with WhatsApp > Linked Devices\n");
      }
  
      if (connection === "open") {
        console.log("✅ WhatsApp connected! Issue Tracker Bot is running...");
        console.log(`🎯 Monitoring: ${CONFIG.TARGET_GROUP_JID || "ALL groups"}`);
        console.log(`📌 Trigger keyword: "${CONFIG.TRIGGER_PREFIX}"`);
        console.log(`📊 Saving to: ${CONFIG.EXCEL_FILE}\n`);
      }
  
      if (connection === "close") {
        const shouldReconnect =
          lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
  
        if (shouldReconnect) {
          console.log(`⚠️  Disconnected. Reconnecting in ${CONFIG.RECONNECT_DELAY_MS / 1000}s...`);
          setTimeout(startBot, CONFIG.RECONNECT_DELAY_MS);
        } else {
          console.log("🚫 Logged out. Delete the auth_session folder and restart to re-login.");
        }
      }
    });
  
    // ── Message handler ───────────────────────────────────────────────────
    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify") return;
  
      for (const msg of messages) {
        try {
          const jid = msg.key.remoteJid;
  
          // Only process group messages
          if (!isJidGroup(jid)) continue;
  
          // If a specific group is configured, skip others
          if (CONFIG.TARGET_GROUP_JID && jid !== CONFIG.TARGET_GROUP_JID) continue;
  
          // Extract plain text from various message types
          const text =
            msg.message?.conversation ||
            msg.message?.extendedTextMessage?.text ||
            msg.message?.imageMessage?.caption ||
            msg.message?.videoMessage?.caption ||
            "";
  
          if (!text.toLowerCase().startsWith(CONFIG.TRIGGER_PREFIX.toLowerCase())) continue;
  
          // Get sender's display name
          const senderId   = msg.key.participant || msg.key.remoteJid;
          const pushName   = msg.pushName || senderId.split("@")[0];
  
          // Get group name
          let groupName = "Unknown Group";
          try {
            const groupMeta = await sock.groupMetadata(jid);
            groupName = groupMeta.subject;
          } catch { /* ignore if metadata fetch fails */ }
  
          const timestamp = new Date(msg.messageTimestamp * 1000);
  
          console.log(`\n📨 New issue detected!`);
          console.log(`   Group   : ${groupName}`);
          console.log(`   From    : ${pushName}`);
          console.log(`   Message : ${text}`);
          console.log(`   Time    : ${timestamp.toLocaleString("en-IN")}`);
  
          await appendIssueToExcel({
            reporter:  pushName,
            groupName,
            message:   text,
            timestamp,
          });
  
          // Optional: Send a confirmation reply back to the group
          // Uncomment if you want the bot to acknowledge each issue
          /*
          await sock.sendMessage(jid, {
            text: `✅ Issue logged! (#${rowNumber})\n_Use the Excel sheet to track status._`,
          }, { quoted: msg });
          */
  
        } catch (err) {
          console.error("❌ Error processing message:", err.message);
        }
      }
    });
  }
  
  // ── Bootstrap ──────────────────────────────────────────────────────────────
  console.log("🚀 Starting WhatsApp Issue Tracker Bot...\n");
  getOrCreateWorkbook()
    .then(startBot)
    .catch(console.error);