declare global { interface Window { __EMAIL_STUDIO_ASSETS__?: Record<string,string>; } }
export function assetUrl(path:string) { return window.__EMAIL_STUDIO_ASSETS__?.[path] || path; }
export function resolveHtmlAssets(html:string) {
  const assets=window.__EMAIL_STUDIO_ASSETS__;
  if(!assets)return html;
  for(const [path,url] of Object.entries(assets)) html=html.split(path).join(url);
  return html;
}
