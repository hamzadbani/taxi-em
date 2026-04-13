import { DriversProvider } from "@/components/providers/drivers-provider";

export default function DriversLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DriversProvider>{children}</DriversProvider>;
}
