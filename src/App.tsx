import React, { useState, useEffect, useMemo } from 'react';
import { 
  Droplets, 
  Plus, 
  Settings as SettingsIcon, 
  History, 
  GlassWater, 
  Trash2, 
  Bell, 
  BellOff,
  Trophy,
  Calendar
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Cell 
} from 'recharts';
import { format, startOfDay, subDays, isSameDay } from 'date-fns';
import { toast, Toaster } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';

import { WaterLog, UserSettings, AppState } from './types';
import { DEFAULT_GOAL, DEFAULT_INTERVAL, VOLUME_PRESETS, STORAGE_KEY } from './constants';

export default function App() {
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse state', e);
      }
    }
    return {
      logs: [],
      settings: {
        dailyGoal: DEFAULT_GOAL,
        reminderEnabled: true,
        reminderInterval: DEFAULT_INTERVAL,
        weight: 70,
      }
    };
  });

  const [activeTab, setActiveTab] = useState('dashboard');

  // Sync with localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  // Reminder Logic
  useEffect(() => {
    if (!state.settings.reminderEnabled) return;

    const lastLog = state.logs.length > 0 
      ? Math.max(...state.logs.map(l => l.timestamp))
      : Date.now();

    const checkReminder = () => {
      const now = Date.now();
      const diffMinutes = (now - lastLog) / (1000 * 60);
      
      if (diffMinutes >= state.settings.reminderInterval) {
        toast("Hydration Reminder!", {
          description: "Sync your system with H2O. Stay optimized.",
          className: "glass-card border-cyan-400/30 text-white",
          icon: <Droplets className="h-4 w-4 text-cyan-400" />,
          action: {
            label: "Log 250ml",
            onClick: () => addLog(250),
          },
        });
      }
    };

    const intervalId = setInterval(checkReminder, 60000); // Check every minute
    return () => clearInterval(intervalId);
  }, [state.settings.reminderEnabled, state.settings.reminderInterval, state.logs]);

  const addLog = (amount: number) => {
    const newLog: WaterLog = {
      id: Math.random().toString(36).substr(2, 9),
      amount,
      timestamp: Date.now(),
    };
    setState(prev => ({
      ...prev,
      logs: [newLog, ...prev.logs]
    }));
    toast.success(`Logged ${amount}ml`, {
      className: "glass-card border-cyan-400/30 text-white",
      icon: <GlassWater className="h-4 w-4 text-cyan-400" />
    });
  };

  const removeLog = (id: string) => {
    setState(prev => ({
      ...prev,
      logs: prev.logs.filter(l => l.id !== id)
    }));
  };

  const updateSettings = (newSettings: Partial<UserSettings>) => {
    setState(prev => ({
      ...prev,
      settings: { ...prev.settings, ...newSettings }
    }));
  };

  const todayLogs = useMemo(() => {
    const today = startOfDay(new Date());
    return state.logs.filter(log => log.timestamp >= today.getTime());
  }, [state.logs]);

  const todayTotal = useMemo(() => {
    return todayLogs.reduce((sum, log) => sum + log.amount, 0);
  }, [todayLogs]);

  const progress = Math.min((todayTotal / state.settings.dailyGoal) * 100, 100);

  const historyData = useMemo(() => {
    const data = [];
    for (let i = 6; i >= 0; i--) {
      const day = subDays(new Date(), i);
      const total = state.logs
        .filter(log => isSameDay(new Date(log.timestamp), day))
        .reduce((sum, log) => sum + log.amount, 0);
      data.push({
        name: format(day, 'EEE'),
        amount: total,
      });
    }
    return data;
  }, [state.logs]);

  return (
    <div className="min-h-screen bg-[#020617] text-[#e2e8f0] font-sans relative flex flex-col items-center py-8 px-4 overflow-x-hidden">
      <div className="atmospheric-bg">
        <div className="blur-orb-1"></div>
        <div className="blur-orb-2"></div>
        <div className="blur-orb-3"></div>
      </div>

      <Toaster position="top-right" />
      
      <div className="w-full max-w-lg space-y-10 relative z-10">
        {/* Header */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center border border-cyan-400/30">
              <Droplets className="h-6 w-6 text-cyan-400" />
            </div>
            <div>
              <h1 className="text-xl font-light tracking-[0.2em] uppercase text-white">H2O Aura</h1>
              <div className="h-[1px] w-full bg-cyan-400/30 mt-1"></div>
            </div>
          </div>
          <SettingsDialog settings={state.settings} onUpdate={updateSettings} />
        </header>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="flex justify-center mb-8">
            <TabsList className="bg-white/5 border border-white/10 backdrop-blur-md p-1 rounded-full px-2">
              <TabsTrigger value="dashboard" className="rounded-full data-[state=active]:bg-cyan-500 data-[state=active]:text-slate-900 transition-all duration-300 text-[10px] uppercase tracking-widest px-6">
                Status
              </TabsTrigger>
              <TabsTrigger value="history" className="rounded-full data-[state=active]:bg-cyan-500 data-[state=active]:text-slate-900 transition-all duration-300 text-[10px] uppercase tracking-widest px-6">
                History
              </TabsTrigger>
              <TabsTrigger value="logs" className="rounded-full data-[state=active]:bg-cyan-500 data-[state=active]:text-slate-900 transition-all duration-300 text-[10px] uppercase tracking-widest px-6">
                Timeline
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="dashboard" className="space-y-8 outline-none">
            {/* Center Focus: Hydration Gauge */}
            <div className="flex flex-col items-center justify-center py-4">
              <div className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center">
                {/* Outer Decorative Rings */}
                <div className="absolute inset-0 rounded-full border border-white/5"></div>
                <div className="absolute inset-4 rounded-full border border-white/5"></div>
                <div className="absolute inset-10 rounded-full border-2 border-cyan-400/10"></div>
                
                {/* Circular Progress SVG */}
                <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="3" />
                  <motion.circle 
                    cx="50" cy="50" r="44" fill="none" stroke="#22d3ee" strokeWidth="3" 
                    strokeDasharray="276" 
                    initial={{ strokeDashoffset: 276 }}
                    animate={{ strokeDashoffset: 276 - (276 * progress / 100) }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                    strokeLinecap="round" 
                    className="drop-shadow-[0_0_12px_rgba(34,211,238,0.6)]" 
                  />
                </svg>

                {/* Inner Glass Content */}
                <div className="w-[80%] h-[80%] rounded-full bg-white/5 backdrop-blur-xl border border-white/10 flex flex-col items-center justify-center shadow-2xl relative z-10 overflow-hidden">
                  <div 
                    className="absolute bottom-0 left-0 w-full bg-cyan-500/10 transition-all duration-1000 ease-in-out" 
                    style={{ height: `${progress}%` }}
                  />
                  <span className="text-cyan-400 text-[10px] tracking-[0.2em] uppercase mb-2 relative z-10">Hydration</span>
                  <div className="flex items-baseline relative z-10">
                    <span className="text-6xl font-light text-white tracking-tighter">{Math.round(progress)}</span>
                    <span className="text-xl text-cyan-400/60 ml-1">%</span>
                  </div>
                  <span className="text-white/40 text-[10px] font-mono mt-2 tracking-widest relative z-10">{todayTotal} / {state.settings.dailyGoal}ml</span>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-3 gap-4">
              {VOLUME_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  onClick={() => addLog(preset.value)}
                  className="glass-card flex flex-col items-center justify-center gap-3 p-4 hover:bg-white/10 transition-all border border-white/5 group"
                >
                  <GlassWater className="h-5 w-5 text-cyan-400/60 group-hover:text-cyan-400 group-hover:scale-110 transition-all" />
                  <span className="text-[10px] font-bold tracking-widest text-white/80 uppercase">{preset.label}</span>
                </button>
              ))}
            </div>

            {/* Streak & Status HUD */}
            <div className="grid grid-cols-2 gap-4">
              <div className="glass-card p-5">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[10px] uppercase tracking-widest text-cyan-400">Streak</span>
                  <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
                </div>
                <div className="text-3xl font-light">14 <span className="text-sm text-white/30 uppercase tracking-widest">Days</span></div>
              </div>
              <div className="glass-card p-5 flex flex-col justify-center">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-xl border ${state.settings.reminderEnabled ? 'bg-cyan-500/10 border-cyan-400/30 text-cyan-400' : 'bg-white/5 border-white/10 text-white/40'}`}>
                    {state.settings.reminderEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
                  </div>
                  <div>
                    <div className="text-[10px] text-white/40 uppercase tracking-widest">Reminders</div>
                    <div className="text-xs font-bold text-white uppercase tracking-widest">{state.settings.reminderEnabled ? 'Active' : 'Muted'}</div>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="history" className="space-y-6 outline-none">
            <div className="glass-card p-6">
              <div className="mb-8">
                <span className="text-[10px] uppercase tracking-widest text-cyan-400 block mb-1">Efficiency Graph</span>
                <h3 className="text-lg font-light tracking-wide">Last 7 Cycles</h3>
              </div>
              <div className="h-64 mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={historyData}>
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#475569', fontSize: 10, fontWeight: 600 }}
                    />
                    <YAxis hide />
                    <Tooltip 
                      cursor={{ fill: 'rgba(255,255,255,0.05)', radius: 8 }}
                      contentStyle={{ backgroundColor: 'rgba(2, 6, 23, 0.95)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                      itemStyle={{ color: '#22d3ee', fontWeight: 'bold' }}
                    />
                    <Bar dataKey="amount" radius={[2, 2, 2, 2]}>
                      {historyData.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={entry.amount >= state.settings.dailyGoal ? '#22d3ee' : '#1e293b'} 
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="logs" className="space-y-4 outline-none">
            {todayLogs.length === 0 ? (
              <div className="text-center py-20 text-white/20 uppercase tracking-[0.3em] font-light italic">No timeline data available</div>
            ) : (
              <div className="space-y-3">
                <AnimatePresence initial={false}>
                  {todayLogs.map((log) => (
                    <motion.div
                      key={log.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="glass-card flex items-center justify-between p-4 border border-white/5"
                    >
                      <div className="flex items-center gap-4">
                        <div className="text-[10px] font-mono text-cyan-400/60 uppercase">{format(new Date(log.timestamp), 'HH:mm')}</div>
                        <div className="w-[1px] h-4 bg-white/10"></div>
                        <div className="text-sm tracking-widest text-white/80 uppercase">{log.amount}ml <span className="text-[10px] text-white/30 ml-1">Input</span></div>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => removeLog(log.id)}
                        className="text-white/20 hover:text-red-400 transition-colors rounded-full"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Footer Info */}
        <footer className="pt-10 flex items-center justify-between border-t border-white/5 relative z-10">
          <div className="flex items-center gap-8">
            <div>
              <div className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-1">Status</div>
              <div className="text-xs text-green-400 uppercase tracking-widest flex items-center gap-2">
                Optimized <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-1">Focus Score</div>
              <div className="text-lg font-mono tracking-tighter text-white">0.94</div>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-1">Reminders</div>
              <div className="text-xs text-cyan-400 font-mono">14:00 <span className="text-[9px] opacity-60">PM</span></div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

function SettingsDialog({ settings, onUpdate }: { settings: UserSettings; onUpdate: (val: Partial<UserSettings>) => void }) {
  const [goal, setGoal] = useState(settings.dailyGoal);
  const [interval, setInterval] = useState(settings.reminderInterval);
  const [reminders, setReminders] = useState(settings.reminderEnabled);

  const handleSave = () => {
    onUpdate({ dailyGoal: goal, reminderInterval: interval, reminderEnabled: reminders });
    toast.success("H2O Aura Parameters Updated", {
      className: "glass-card border-cyan-400/30 text-white",
    });
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="glass-card hover:bg-white/10 text-white/60 hover:text-white transition-all w-10 h-10 border border-white/10">
          <SettingsIcon className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="glass-card p-8 border-white/10 text-[#e2e8f0] shadow-2xl overflow-hidden max-sm:w-[95%]">
        <div className="atmospheric-bg absolute">
          <div className="blur-orb-1 opacity-20"></div>
        </div>
        <DialogHeader className="relative z-10">
          <DialogTitle className="text-2xl font-light tracking-widest uppercase text-white">System Config</DialogTitle>
          <DialogDescription className="text-white/40 text-xs uppercase tracking-widest">Adjust H2O Aura Parameters</DialogDescription>
        </DialogHeader>
        <div className="space-y-10 py-8 relative z-10">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <Label className="text-[10px] uppercase tracking-[0.2em] text-white/60">Target Volume (ml)</Label>
              <span className="cyan-neon-text font-mono text-lg">{goal}</span>
            </div>
            <Slider
              value={[goal]}
              max={5000}
              step={100}
              onValueChange={(vals) => setGoal(vals[0])}
              className="py-2"
            />
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <Label className="text-[10px] uppercase tracking-[0.2em] text-white/60">Sync Interval (min)</Label>
              <span className="cyan-neon-text font-mono text-lg">{interval}</span>
            </div>
            <Slider
              value={[interval]}
              max={180}
              min={15}
              step={15}
              onValueChange={(vals) => setInterval(vals[0])}
              className="py-2"
            />
          </div>

          <div className="flex items-center justify-between p-4 glass-card border-white/5 bg-white/[0.02]">
            <div className="space-y-1">
              <Label className="text-[10px] uppercase tracking-widest font-bold text-white">Neural Synaptic Sync</Label>
              <p className="text-[9px] text-white/40 uppercase tracking-tighter">Enable periodic H2O reminders.</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setReminders(!reminders)}
              className={`rounded-full px-4 text-[10px] uppercase tracking-widest font-bold transition-all ${reminders ? 'bg-cyan-500 text-slate-900 border-transparent shadow-[0_0_10px_rgba(34,211,238,0.3)]' : 'bg-transparent text-white/40 border-white/10'}`}
            >
              {reminders ? 'Online' : 'Muted'}
            </Button>
          </div>
        </div>
        <DialogFooter className="relative z-10 sm:justify-start">
          <DialogTrigger asChild>
            <Button onClick={handleSave} className="cyan-btn w-full py-7 text-[11px]">
              Authorize Changes
            </Button>
          </DialogTrigger>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

