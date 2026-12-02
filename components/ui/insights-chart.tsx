"use client";

import { ChartNoAxesColumn, HeartIcon, CalendarIcon } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

export const description = "Entries bar chart";

// Chart Settings
const chartConfig = {
  desktop: {
    label: "Count",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

// Chart Props
interface InsightsChartProps {
  chartData: any;
  className: string;
  isWeekSelected: boolean;
  totalEntries: number;
  periodEntries: number;
}

export function InsightsChart({
  chartData,
  className,
  isWeekSelected,
  totalEntries,
  periodEntries,
}: InsightsChartProps) {
  return (
    <Card className={`${className} !bg-white !text-jar-charcoal`}>
      <CardHeader>
        {isWeekSelected ? (
          <>
            {/* Renders Weekly Chart */}
            <div className="flex justify-between">
              <div className="grid col-span-2 grid-flow-col grid-rows-2 grid-cols-6 ">
                <ChartNoAxesColumn className="size-10 align-center row-span-2 col-span-1 hidden lg:block" />
                <CardTitle className="row-span-1 col-span-5">
                  Weekly Activity
                </CardTitle>
                <CardDescription className="row-span-1 col-span-5 text-jar-gray">
                  Gratitude entries over the last 7 days.
                </CardDescription>
              </div>

              <div className="flex justify-end">
                {/* Weekly Entries */}
                <HoverCard openDelay={0} closeDelay={100}>
                  <HoverCardTrigger>
                    <div className="flex justify-end max-w-[250px]">
                      <CalendarIcon className="m-1 align-center" />
                      <span className="m-1 font-bold">{periodEntries}</span>
                    </div>
                  </HoverCardTrigger>
                  <HoverCardContent>Weekly Entries</HoverCardContent>
                </HoverCard>

                {/* Total Entries */}
                <HoverCard openDelay={0} closeDelay={100}>
                  <HoverCardTrigger>
                    <div className="flex justify-end max-w-[250px]">
                      <HeartIcon className="m-1" />
                      <span className="m-1 font-bold">{totalEntries}</span>
                    </div>
                  </HoverCardTrigger>
                  <HoverCardContent>Total Entries</HoverCardContent>
                </HoverCard>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Renders Yearly Chart */}
            <div className="flex justify-between">
              <div className="grid col-span-2 grid-flow-col grid-rows-2 grid-cols-6">
                <ChartNoAxesColumn className="size-10 align-center row-span-2 col-span-1" />
                <CardTitle className="row-span-1 col-span-5">
                  Monthly Activity
                </CardTitle>
                <CardDescription className="row-span-1 col-span-5 text-jar-gray">
                  Gratitude entries by month over the last year.
                </CardDescription>
              </div>

              <div className="flex justify-end">
                {/* Yearly Entries */}
                <HoverCard openDelay={0} closeDelay={100}>
                  <HoverCardTrigger>
                    <div className="flex justify-end max-w-[250px]">
                      <CalendarIcon className="m-1 align-center" />
                      <span className="m-1 font-bold">{periodEntries}</span>
                    </div>
                  </HoverCardTrigger>
                  <HoverCardContent>Yearly Entries</HoverCardContent>
                </HoverCard>

                {/* Total Entries */}
                <HoverCard openDelay={0} closeDelay={100}>
                  <HoverCardTrigger>
                    <div className="flex justify-end max-w-[250px]">
                      <HeartIcon className="m-1" />
                      <span className="m-1 font-bold">{totalEntries}</span>
                    </div>
                  </HoverCardTrigger>
                  <HoverCardContent>Total Entries</HoverCardContent>
                </HoverCard>
              </div>
            </div>
          </>
        )}
      </CardHeader>

      {/* Chart Render Settings */}
      <CardContent className="h-full">
        <ChartContainer config={chartConfig}>
          <BarChart accessibilityLayer data={chartData}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="bar"
              tickLine={false}
              tickMargin={10}
              axisLine={false}
              tickFormatter={(value) => value.slice(0, 3)}
            />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent hideLabel />}
            />
            <Bar dataKey="entries" fill="var(--color-desktop)" radius={8} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
