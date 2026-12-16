import { getDataset } from "@/lib/data/get-dataset";
import { HomeView } from "./home-view";

export default async function Home() {
  return <HomeView dataset={await getDataset()} />;
}
