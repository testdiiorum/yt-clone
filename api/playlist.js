export default async function handler(req, res) {
  try {
    const { url } = req.query;

    const match = url.match(/[?&]list=([^&]+)/);
    if (!match) {
      return res.status(400).json({ error: "Geçersiz URL" });
    }

    const playlistId = match[1];

    const response = await fetch(
      `https://www.youtube.com/playlist?list=${playlistId}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36"
        }
      }
    );

    const html = await response.text();

    // Daha sağlam yakalama
    const jsonMatch = html.match(/ytInitialData"\s*:\s*(\{.*?\})\s*,\s*"/);

    if (!jsonMatch) {
      return res.status(500).json({
        error: "YouTube veri yapısı değişmiş olabilir"
      });
    }

    const data = JSON.parse(jsonMatch[1]);

    let totalSeconds = 0;
    let videoCount = 0;

    const contents =
      data.contents.twoColumnBrowseResultsRenderer.tabs[0]
        .tabRenderer.content.sectionListRenderer.contents[0]
        .itemSectionRenderer.contents[0]
        .playlistVideoListRenderer.contents;

    contents.forEach(item => {
      const video = item.playlistVideoRenderer;
      if (!video) return;

      videoCount++;

      const lengthText = video.lengthText?.simpleText;
      if (!lengthText) return;

      const parts = lengthText.split(":").map(Number);

      let sec = 0;
      if (parts.length === 3) {
        sec = parts[0]*3600 + parts[1]*60 + parts[2];
      } else {
        sec = parts[0]*60 + parts[1];
      }

      totalSeconds += sec;
    });

    res.status(200).json({ totalSeconds, videoCount });

  } catch (e) {
    res.status(500).json({ error: "Hata: " + e.message });
  }
}