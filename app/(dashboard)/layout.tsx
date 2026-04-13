import { DashboardLanguageProvider } from "@/components/providers/dashboard-language-provider";
import { DashboardProvider } from "@/components/providers/dashboard-provider";
import { ReservationReminderNotifier } from "@/components/providers/reservation-reminder-notifier";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardLanguageProvider>
      <DashboardProvider>
        <ReservationReminderNotifier />
        {children}
      </DashboardProvider>
    </DashboardLanguageProvider>
  );
}
