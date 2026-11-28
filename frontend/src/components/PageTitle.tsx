import { useRegion } from "../region/context";

/** React 19 hoists <title> into <head>; each page names itself after the deployment. */
export function PageTitle({ title }: { title?: string }) {
  const { siteTitle } = useRegion();
  return <title>{title === undefined ? siteTitle : `${title} · ${siteTitle}`}</title>;
}
