"use strict";

async function checkRelease() {
  const repo = "MichaelHong/desktop-pet-hub";
  const platforms = [
    { id: "windows", suffix: "Windows-x64.exe" },
    { id: "macos", suffix: "macOS-universal.zip" },
  ];
  try {
    const response = await fetch("https://api.github.com/repos/" + repo + "/releases?per_page=12", {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!response.ok) return;
    const releases = await response.json();
    if (!Array.isArray(releases)) return;
    const english = document.documentElement.lang === "en";
    for (const release of releases) {
      if (release.draft || !/^v\d+\.\d+\.\d+$/.test(release.tag_name) || !Array.isArray(release.assets)) continue;
      const version = release.tag_name.slice(1);
      const urls = platforms.map(({ suffix }) => {
        const name = "DesktopPetHub-" + version + "-" + suffix;
        const url = "https://github.com/" + repo + "/releases/download/" + release.tag_name + "/" + name;
        return release.assets.some(asset => asset.name === name && asset.browser_download_url === url) ? url : null;
      });
      if (urls.some(url => !url)) continue;
      const label = english ? (release.prerelease ? " public beta" : " released")
        : (release.prerelease ? " 公开测试" : " 已发布");
      platforms.forEach(({ id }, index) => {
        const panel = document.querySelector('[data-platform="' + id + '"]');
        panel.querySelector("a").href = urls[index];
        panel.querySelector(".release-state").lastChild.textContent = " " + release.tag_name + label;
      });
      return;
    }
  } catch {
    // The current public download links are already available in the HTML.
  }
}

void checkRelease();
