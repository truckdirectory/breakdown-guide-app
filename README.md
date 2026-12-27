# Truck Repair Directory - Breakdown Guide app

A small static web app for drivers and fleets with a broken-down truck in the US or Canada:

- **Find truck service:** nearby repair shops, mobile mechanics, tire service and heavy-duty towing, live from the [Truck Repair Directory API](https://truckrepairdirectory.com/developers/).
- **Diagnose:** look up J1939 fault codes, ABS blink codes, transmission codes and Thermo King / Carrier reefer alarms in plain English, with what similar breakdowns usually needed.

Live: [Hugging Face Space](https://huggingface.co/spaces/TruckRepairDirectory/breakdown-guide) · Data: [commercial-truck-breakdown-guide](https://github.com/truckdirectory/commercial-truck-breakdown-guide)

Plain HTML, CSS and JavaScript, no build step: open `index.html` or serve the folder. Uses the free Truck Repair Directory API (attribution link required).

Information only. Not a substitute for a qualified mechanic. In an emergency on the road call 911.

Operated by MTS Mobile Truck Repair Service LLC · [truckrepairdirectory.com](https://truckrepairdirectory.com/)

## Use it from an AI assistant (MCP)
The same directory search is available to Claude, ChatGPT and other MCP clients at `https://truckrepairdirectory.com/mcp` (also `https://findtrucksservice.com/mcp`). Examples: [truck-repair-api-examples](https://github.com/truckdirectory/truck-repair-api-examples).
