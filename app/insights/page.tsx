import { createClient } from "@/lib/supabase/server";
import { InsightsChart } from "@/components/ui/insights-chart";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"

// Function to sort elements from week and month data
function sortElements(arrayData: any, lastItem: any){
  const finalArray = [...arrayData]
  const newArray = finalArray.splice(0, ++lastItem)
  finalArray.push(...newArray)
  return finalArray
}

// Renders Insight Page
export default async function InsightsPage() {

  // Init supabase client
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  // Get user session
  const isSignedIn = !error && Boolean(data?.claims?.sub);
  
  // Reject unauthenticated users
  if (!isSignedIn) {
    redirect("/auth/login");
  }

  // Init on screen values
  let totalEntries: number | null = 0;
  let weeklyEntries: number | null = 0;
  let yearEntries: number | null = 0;

  // Daily Data (last 7 days)
  const dailyData = [
    { bar: "Sunday", entries: 0 },
    { bar: "Monday", entries: 0 },
    { bar: "Tuesday", entries: 0 },
    { bar: "Wednesday", entries: 0 },
    { bar: "Thursday", entries: 0 },
    { bar: "Friday", entries: 0 },
    { bar: "Saturday", entries: 0 },
  ];
  
  // Monthly Data (last 12 months)
  const monthlyData = [
    { bar: "January", entries: 0},
    { bar: "February", entries: 0},
    { bar: "March", entries: 0},
    { bar: "April", entries: 0},
    { bar: "May", entries: 0},
    { bar: "June", entries: 0},
    { bar: "Jule", entries: 0},
    { bar: "August", entries: 0},
    { bar: "September", entries: 0},
    { bar: "October", entries: 0},
    { bar: "November", entries: 0},
    { bar: "December", entries: 0},
  ]

  // Set today
  const today = new Date();
  
  // Set last 7 week
  const last7days = new Date();
  last7days.setDate(last7days.getDate() - 6);
  last7days.setHours(0,0,0,0);
  
  // Set actual year
  const year = (new Date()).getFullYear();

  // Get total Entries from database
  const { data: allEntries } = await supabase
    .from("gratitude_entry")
    .select("*", { count: "exact" })
    .eq("owner_id", data!.claims!.sub);

  // Set totalEntries value
  if (allEntries != null) totalEntries = allEntries.length;

  // Filter last week entries
  const lastWeekEntries = allEntries?.filter((entry) => {
    return new Date(entry.created) > last7days;
  });

  // Save last 7 days entries and counter
  if (lastWeekEntries != null) {
    // Set weeklyEntries value
    weeklyEntries = lastWeekEntries.length;

    for (let index = 0; index < lastWeekEntries.length; index++) {
      dailyData[new Date(lastWeekEntries[index].created).getDay()].entries++;
    }
  }

  // Filter this year entries
  const thisYearEntries = allEntries?.filter((entry) => {
    return (new Date(entry.created)).getFullYear() == year;
  })

  // Save this year entries and counter
  if (thisYearEntries != null) {
    yearEntries = thisYearEntries.length;

    for (let index = 0; index < thisYearEntries.length; index++) {
      monthlyData[new Date(thisYearEntries[index].created).getMonth()].entries++;
    }
  }

  // Save chart data
  const dailyChartData = sortElements(dailyData, today.getDay())
  const monthlyChartData = sortElements(monthlyData, today.getMonth())

  // Get today's entries
  today.setHours(0,0,0,0);
  const todayEntries = lastWeekEntries?.filter((entry) => {
    return new Date(entry.created) > today;
  });


  return (
    <Suspense fallback={<div className="min-h-screen bg-white p-8 text-jar-charcoal">Loading...</div>}>
      <div className="min-h-screen bg-white text-jar-charcoal">
      <main className="mx-auto p-8 w-auto max-w-7xl">
        {/* HEADER */}
        <div className="mx-auto mb-8 flex max-w-3xl flex-col items-center text-center">
          <h1 className="max-w-xl text-3xl font-semibold leading-tight sm:text-4xl md:mt-8">
            Your Insights
          </h1>
          <h2>A look at your gratitude journey and the moments that matter.</h2>
        </div>

        {/* BODY */}
        <div className="grid lg:grid-cols-3 lg:gap-10 w-full grid-cols-1 ">
        
          {/* Chart */}
          <Tabs defaultValue="weekly" className="col-span-2">
            <TabsList className="bg-jar-sage-light">
              <TabsTrigger className="text-jar-charcoal dark:text-jar-charcoal dark:hover:text-jar-charcoal dark:data-[state=active]:bg-white dark:data-[state=active]:text-jar-charcoal" value="weekly">Week</TabsTrigger>
              <TabsTrigger className="text-jar-charcoal dark:text-jar-charcoal dark:hover:text-jar-charcoal dark:data-[state=active]:bg-white dark:data-[state=active]:text-jar-charcoal" value="monthly">Month</TabsTrigger>
            </TabsList>
            <TabsContent value="weekly">
              <InsightsChart chartData={dailyChartData} className="col-span-2 h-full" isWeekSelected={true} totalEntries={totalEntries} periodEntries={weeklyEntries}/>
            </TabsContent>
            <TabsContent value="monthly">
              <InsightsChart chartData={monthlyChartData} className="col-span-2 h-full" isWeekSelected={false} totalEntries={totalEntries} periodEntries={yearEntries}/>
            </TabsContent>
          </Tabs>

          {/* Scroll Area */}
          <ScrollArea className="col-span-1 max-h-[550px] mt-10"> 
            <h2 className="font-bold text-center">Today's Memories</h2>
            <Separator className="my-2" />
            {todayEntries?.map((entry) => (
              <div key={entry.id}>
                {entry.content}
                <Separator className="my-2" />
              </div>
            ))}
          </ScrollArea>
        </div>
      </main>
      </div>
    </Suspense>
  );
}
