import React, { useState, useMemo } from 'react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip, 
  ResponsiveContainer,
  Sector
} from 'recharts';
import { 
  DollarSign, 
  CreditCard, 
  Compass, 
  Car, 
  Hotel, 
  Utensils, 
  ShoppingBag, 
  Users, 
  Info,
  ChevronDown,
  ChevronUp,
  Percent,
  Sparkles
} from 'lucide-react';
import { TripItinerary, CostCategoryItem } from '../types/trip';

interface CostBreakdownPieChartProps {
  itinerary: TripItinerary;
  numberOfTravelers?: number;
  budgetTier?: string;
  compactMode?: boolean;
}

const CATEGORY_META = {
  activities: {
    name: 'Activities & Tours',
    color: '#6366F1', // indigo-500
    icon: Compass,
    bgLight: 'bg-indigo-50',
    borderLight: 'border-indigo-200',
    textColor: 'text-indigo-700',
  },
  transport: {
    name: 'Transit & Travel',
    color: '#F59E0B', // amber-500
    icon: Car,
    bgLight: 'bg-amber-50',
    borderLight: 'border-amber-200',
    textColor: 'text-amber-700',
  },
  lodging: {
    name: 'Hotel & Lodging',
    color: '#10B981', // emerald-500
    icon: Hotel,
    bgLight: 'bg-emerald-50',
    borderLight: 'border-emerald-200',
    textColor: 'text-emerald-700',
  },
  dining: {
    name: 'Dining & Cafes',
    color: '#F43F5E', // rose-500
    icon: Utensils,
    bgLight: 'bg-rose-50',
    borderLight: 'border-rose-200',
    textColor: 'text-rose-700',
  },
  misc: {
    name: 'Contingency & Misc',
    color: '#0EA5E9', // sky-500
    icon: ShoppingBag,
    bgLight: 'bg-sky-50',
    borderLight: 'border-sky-200',
    textColor: 'text-sky-700',
  }
};

export const CostBreakdownPieChart: React.FC<CostBreakdownPieChartProps> = ({
  itinerary,
  numberOfTravelers = 2,
  budgetTier = 'Moderate',
  compactMode = false
}) => {
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');
  const [perPerson, setPerPerson] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [isExpanded, setIsExpanded] = useState(true);

  const travelers = Math.max(1, numberOfTravelers);
  const totalDays = Math.max(1, itinerary.totalDays || itinerary.days?.length || 1);
  const nights = Math.max(1, totalDays - 1);
  const inrToUsdRate = 0.0118; // approx 1 USD = ~85 INR

  // Calculate dynamic costs by parsing activities & budget tier
  const costData = useMemo(() => {
    // Multipliers based on budget tier
    const tier = (budgetTier || 'Moderate').toLowerCase();
    let hotelPerNight = 3800;
    let mealPerDayPerPerson = 1200;
    let localTransitPerDay = 1000;
    let activityPerDayPerPerson = 900;

    if (tier.includes('budget')) {
      hotelPerNight = 1600;
      mealPerDayPerPerson = 600;
      localTransitPerDay = 500;
      activityPerDayPerPerson = 400;
    } else if (tier.includes('luxury')) {
      hotelPerNight = 9500;
      mealPerDayPerPerson = 3200;
      localTransitPerDay = 2800;
      activityPerDayPerPerson = 2400;
    }

    // Tally items from the actual generated schedule
    let activityCount = 0;
    let diningCount = 0;
    let transitCount = 0;
    let lodgingCount = 0;

    (itinerary.days || []).forEach(day => {
      (day.activities || []).forEach(act => {
        const cat = (act.category || '').toLowerCase();
        const title = (act.title || '').toLowerCase();

        if (cat.includes('lodg') || cat.includes('hotel') || title.includes('hotel') || title.includes('check-in')) {
          lodgingCount++;
        } else if (cat.includes('din') || cat.includes('food') || cat.includes('lunch') || cat.includes('dinner') || title.includes('lunch') || title.includes('dinner')) {
          diningCount++;
        } else if (cat.includes('trans') || cat.includes('train') || cat.includes('flight') || cat.includes('bus') || act.travelFromPrevious) {
          transitCount++;
        } else {
          activityCount++;
        }
      });
    });

    // Compute category totals in INR
    const roomsCount = Math.ceil(travelers / 2);
    const lodgingTotal = nights * hotelPerNight * roomsCount;
    
    // Intercity transport estimate + local transit
    const intercityTransport = travelers * (tier.includes('luxury') ? 5500 : tier.includes('budget') ? 1200 : 2500);
    const localTransit = totalDays * localTransitPerDay;
    const transportTotal = intercityTransport + localTransit;

    // Dining total based on planned meals
    const mealsFactor = Math.max(diningCount, totalDays * 2);
    const diningTotal = (mealsFactor / (totalDays * 2 || 1)) * (mealPerDayPerPerson * totalDays * travelers);

    // Activities total based on visited spots
    const actFactor = Math.max(activityCount, totalDays * 2);
    const activitiesTotal = (actFactor / (totalDays * 2 || 1)) * (activityPerDayPerPerson * totalDays * travelers);

    // Misc buffer (~8%)
    const subtotal = lodgingTotal + transportTotal + diningTotal + activitiesTotal;
    const miscTotal = Math.round(subtotal * 0.08);

    const totalInr = lodgingTotal + transportTotal + diningTotal + activitiesTotal + miscTotal;

    const rawCategories: CostCategoryItem[] = [
      {
        name: CATEGORY_META.activities.name,
        categoryKey: 'activities',
        value: Math.round(activitiesTotal),
        percentage: Math.round((activitiesTotal / totalInr) * 100),
        color: CATEGORY_META.activities.color,
        itemCount: Math.max(1, activityCount),
        description: `Museums, monument entry tickets, guided walks & park visits`
      },
      {
        name: CATEGORY_META.transport.name,
        categoryKey: 'transport',
        value: Math.round(transportTotal),
        percentage: Math.round((transportTotal / totalInr) * 100),
        color: CATEGORY_META.transport.color,
        itemCount: Math.max(1, transitCount),
        description: `Train/flight arrival, cabs, local metro & inter-attraction transit`
      },
      {
        name: CATEGORY_META.lodging.name,
        categoryKey: 'lodging',
        value: Math.round(lodgingTotal),
        percentage: Math.round((lodgingTotal / totalInr) * 100),
        color: CATEGORY_META.lodging.color,
        itemCount: nights,
        description: `${nights} night(s) stay (${roomsCount} room(s)) matching ${budgetTier} tier`
      },
      {
        name: CATEGORY_META.dining.name,
        categoryKey: 'dining',
        value: Math.round(diningTotal),
        percentage: Math.round((diningTotal / totalInr) * 100),
        color: CATEGORY_META.dining.color,
        itemCount: Math.max(1, diningCount),
        description: `Regional lunches, authentic dinners, cafes & local refreshments`
      },
      {
        name: CATEGORY_META.misc.name,
        categoryKey: 'misc',
        value: Math.round(miscTotal),
        percentage: Math.max(1, Math.round((miscTotal / totalInr) * 100)),
        color: CATEGORY_META.misc.color,
        itemCount: totalDays,
        description: `Shopping buffer, permits, emergency fund & incidental expenses`
      }
    ];

    return {
      totalInr,
      perPersonInr: Math.round(totalInr / travelers),
      categories: rawCategories
    };
  }, [itinerary, travelers, totalDays, nights, budgetTier]);

  const formatCost = (inrValue: number) => {
    const val = perPerson ? Math.round(inrValue / travelers) : inrValue;
    if (currency === 'USD') {
      const usdVal = Math.round(val * inrToUsdRate);
      return `$${usdVal.toLocaleString()}`;
    }
    return `₹${val.toLocaleString()}`;
  };

  const selectedCategory = activeIndex !== null ? costData.categories[activeIndex] : null;

  // Custom active shape for highlighted pie slice
  const renderActiveShape = (props: any) => {
    const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props;
    return (
      <g>
        <Sector
          cx={cx}
          cy={cy}
          innerRadius={innerRadius - 2}
          outerRadius={outerRadius + 6}
          startAngle={startAngle}
          endAngle={endAngle}
          fill={fill}
        />
        <Sector
          cx={cx}
          cy={cy}
          startAngle={startAngle}
          endAngle={endAngle}
          innerRadius={outerRadius + 8}
          outerRadius={outerRadius + 11}
          fill={fill}
          opacity={0.4}
        />
      </g>
    );
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden transition-all text-xs">
      {/* Header Bar */}
      <div className="p-3.5 bg-gradient-to-r from-slate-900 to-indigo-950 text-white flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
            <DollarSign className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-white text-xs sm:text-sm flex items-center gap-1.5">
              <span>Cost & Expense Distribution</span>
              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-mono bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
                Recharts D3
              </span>
            </h3>
            <p className="text-[10px] text-slate-300">
              Interactive allocation across activities, transit & lodging
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="p-1 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
          title={isExpanded ? "Collapse chart" : "Expand chart"}
        >
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {isExpanded && (
        <div className="p-3.5 space-y-3">
          {/* Controls Bar: Currency & Group/Per-Person Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
              <button
                onClick={() => setCurrency('INR')}
                className={`px-2 py-0.5 rounded font-bold text-[10px] transition-all cursor-pointer ${
                  currency === 'INR'
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ₹ INR
              </button>
              <button
                onClick={() => setCurrency('USD')}
                className={`px-2 py-0.5 rounded font-bold text-[10px] transition-all cursor-pointer ${
                  currency === 'USD'
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                $ USD
              </button>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
              <button
                onClick={() => setPerPerson(false)}
                className={`px-2 py-0.5 rounded font-bold text-[10px] transition-all cursor-pointer ${
                  !perPerson
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Total Trip ({travelers} travelers)
              </button>
              <button
                onClick={() => setPerPerson(true)}
                className={`px-2 py-0.5 rounded font-bold text-[10px] transition-all cursor-pointer ${
                  perPerson
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Per Traveler
              </button>
            </div>
          </div>

          {/* Chart & Summary Row */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            {/* Recharts Pie Chart Container */}
            <div className="sm:col-span-6 flex flex-col items-center justify-center relative">
              <div className="w-full h-48 sm:h-52 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload as CostCategoryItem;
                          return (
                            <div className="bg-slate-900 text-white px-2.5 py-1.5 rounded-xl shadow-lg border border-slate-700 text-[10px] space-y-0.5">
                              <p className="font-bold flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: data.color }} />
                                {data.name}
                              </p>
                              <p className="font-mono text-xs font-bold text-amber-300">
                                {formatCost(data.value)} ({data.percentage}%)
                              </p>
                              <p className="text-[9px] text-slate-300 leading-tight">
                                {data.description}
                              </p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Pie
                      data={costData.categories}
                      cx="50%"
                      cy="50%"
                      innerRadius={46}
                      outerRadius={74}
                      paddingAngle={3}
                      dataKey="value"
                      activeIndex={activeIndex !== null ? activeIndex : undefined}
                      activeShape={renderActiveShape}
                      onMouseEnter={(_, index) => setActiveIndex(index)}
                      onMouseLeave={() => setActiveIndex(null)}
                      onClick={(_, index) => setActiveIndex(activeIndex === index ? null : index)}
                      cursor="pointer"
                    >
                      {costData.categories.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={entry.color} 
                          stroke="#ffffff"
                          strokeWidth={2}
                        />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>

                {/* Donut Center Total Overlay */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                    {perPerson ? "Per Person" : "Estimated Total"}
                  </span>
                  <span className="text-sm sm:text-base font-black text-slate-900 font-mono tracking-tight">
                    {formatCost(costData.totalInr)}
                  </span>
                  <span className="text-[9px] text-indigo-600 font-semibold">
                    {budgetTier} Tier
                  </span>
                </div>
              </div>

              <span className="text-[10px] text-slate-400 text-center mt-1">
                Tap or hover slices to inspect category details
              </span>
            </div>

            {/* Interactive Category List */}
            <div className="sm:col-span-6 space-y-1.5">
              {costData.categories.map((item, index) => {
                const meta = CATEGORY_META[item.categoryKey];
                const Icon = meta.icon;
                const isSelected = activeIndex === index;

                return (
                  <button
                    key={item.categoryKey}
                    type="button"
                    onClick={() => setActiveIndex(isSelected ? null : index)}
                    onMouseEnter={() => setActiveIndex(index)}
                    onMouseLeave={() => setActiveIndex(null)}
                    className={`w-full text-left p-2 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? `${meta.bgLight} ${meta.borderLight} shadow-xs scale-[1.01]`
                        : 'bg-slate-50/70 hover:bg-slate-100/80 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div 
                        className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 text-white font-bold"
                        style={{ backgroundColor: item.color }}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900 text-[11px] truncate">
                            {item.name}
                          </span>
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-white text-slate-700 border border-slate-200">
                            {item.percentage}%
                          </span>
                        </div>
                        <p className="text-[9px] text-slate-500 truncate max-w-[150px]">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0 font-mono">
                      <span className="font-bold text-slate-900 text-xs block">
                        {formatCost(item.value)}
                      </span>
                      <span className="text-[9px] text-slate-400">
                        {perPerson ? '/ traveler' : `for ${travelers}`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Highlight Detail Box */}
          {selectedCategory && (
            <div className="p-2.5 rounded-xl bg-indigo-50/80 border border-indigo-200 flex items-start gap-2.5 animate-fadeIn">
              <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div className="flex-1 text-[11px] text-indigo-900">
                <span className="font-bold">{selectedCategory.name} Overview: </span>
                <span>{selectedCategory.description}. Allocated amount is <strong>{formatCost(selectedCategory.value)}</strong> ({selectedCategory.percentage}% of complete journey budget).</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
