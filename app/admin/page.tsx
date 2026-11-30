import { notFound } from "next/navigation";

// The admin screens were design samples with made-up figures. Nothing here is
// connected to the API, so the route is closed until real admin tools exist.
export default function Page() {
  notFound();
}
