import { useState, useEffect } from "react";
import { format, addDays, subDays, isToday } from "date-fns";
import { ChevronLeft, ChevronRight, CheckCircle2, Circle, ArrowUp, ArrowDown, MoveRight, Calendar, Lock, LogOut, Trophy, Flame, Moon, Sun, Target, GripVertical, Shield } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useTodos, useCreateTodo, useUpdateTodo, useDeleteTodo, useReorderTodos, useRolloverTodos } from "@/hooks/use-todos";
import { Logo, MainIcon } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import type { Todo } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Link } from "wouter";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";

import visionBoardGraphic from "@assets/TOP_10_TRACKER_-_VISION_BOARD_1769738476835.png";
import winnerWalkinLogo from "@assets/WW_LOGO_3D_TRANSPARENT_1784679385347.png";
import irkStopThink from "@assets/Irk-Stop-Think_1784260614329.png";
import irkStopThinkFooter from "@assets/Irk-Stop-Think_1784261421860.png";

// Helper to get formatted date string YYYY-MM-DD
const formatDate = (d: Date) => format(d, "yyyy-MM-dd");

export default function Home() {
  const { user, isAuthenticated, isLoading: authLoading, logout } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isDark, setIsDark] = useState(true);
  const dateStr = formatDate(currentDate);

  const { data: todos = [], isLoading, error } = useTodos(dateStr);
  const { data: streak } = useQuery<any>({ 
    queryKey: ["/api/streaks"],
    enabled: isAuthenticated 
  });

  const { data: visionBoard } = useQuery<any>({
    queryKey: ["/api/vision-board", dateStr],
    queryFn: async () => {
      const res = await fetch(`/api/vision-board?date=${dateStr}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch vision board");
      return res.json();
    },
    enabled: isAuthenticated
  });

  const updateVisionBoard = useMutation({
    mutationFn: (imageUrl: string) => apiRequest("POST", "/api/vision-board", { date: dateStr, imageUrl }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vision-board", dateStr] });
      toast({ title: "Vision uploaded!", description: "Your vision board has been updated." });
    },
    onError: (err: any) => {
      toast({ title: "Upload failed", description: err.message || "Something went wrong. Try a smaller image.", variant: "destructive" });
    }
  });

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        updateVisionBoard.mutate(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  const createTodo = useCreateTodo();
  const updateTodo = useUpdateTodo();
  const deleteTodo = useDeleteTodo();
  const reorderTodos = useReorderTodos();
  const rolloverTodos = useRolloverTodos();

  const isSubscribed = todos && !error;

  // Auto-rollover on date change
  useEffect(() => {
    if (isAuthenticated && !isLoading && isSubscribed) {
      const yesterday = formatDate(subDays(currentDate, 1));
      const todayStr = formatDate(currentDate);
      
      // We only rollover if the current date view has no todos yet
      if (todos.length === 0) {
        rolloverTodos.mutate({
          from: yesterday,
          to: todayStr
        });
      }
    }
  }, [dateStr, isAuthenticated, isSubscribed, isLoading]);

  if (authLoading) return <div className="min-h-screen bg-background flex items-center justify-center font-display text-primary text-4xl animate-pulse">WINNER WALKIN...</div>;

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 text-center space-y-8">
        <div className="flex flex-col items-center space-y-6">
          <h2 className="text-3xl font-bold tracking-tight flex flex-col items-center font-display">
            <span>Winner Walkin</span>
          </h2>
          <div className="flex justify-center w-full overflow-visible py-2">
            <Logo />
          </div>
          <div className="max-w-md space-y-4">
            <h1 className="text-2xl font-bold font-display italic">
              "SUCCESS IS FOUND<br />
              IN YOUR DAILY ROUTINES"
            </h1>
            <p className="text-muted-foreground">
              Log In To Track Your Daily Top 10<br />
              "Seize Your Day"
            </p>
          </div>
        </div>
        <Button size="lg" className="w-full max-w-xs font-bold font-display text-xl h-14" onClick={() => window.location.href = "/api/login"}>
          GET STARTED
        </Button>
      </div>
    );
  }

  if (error && (error as any).status === 403) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 text-center space-y-8">
        <Logo className="scale-125 mb-4" />
        <div className="max-w-md space-y-4 bg-card p-8 rounded-2xl border border-primary/20">
          <Lock className="w-16 h-16 text-primary mx-auto mb-4" />
          <h2 className="text-3xl font-bold font-display uppercase">Subscription Required</h2>
          <p className="text-muted-foreground">The Daily Top 10 Tracker is a premium tool for winners. Subscribe now to unlock access for only $2.99/month.</p>
          <Button 
            size="lg" 
            className="w-full font-bold font-display text-xl h-14 mt-4"
            onClick={async () => {
              const res = await fetch("/api/checkout", { 
                method: "POST", 
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ priceId: "price_1SsthQPp1xxoow4ybgwAYF62" })
              });
              const { url } = await res.json();
              if (url) window.location.href = url;
            }}
          >
            SUBSCRIBE NOW
          </Button>
        </div>
      </div>
    );
  }

  // Handlers
  const handlePrevDay = () => setCurrentDate((d) => subDays(d, 1));
  const handleNextDay = () => setCurrentDate((d) => addDays(d, 1));
  const handleToday = () => setCurrentDate(new Date());

  const handleToggle = (todo: Todo) => {
    updateTodo.mutate({ 
      id: todo.id, 
      completed: !todo.completed,
      date: dateStr
    });
  };

  const handleNoteChange = (id: number, note: string) => {
    updateTodo.mutate({ id, note, date: dateStr });
  };

  const handleCreate = (rank: number, content: string) => {
    if (!content.trim()) return;
    createTodo.mutate({
      content,
      rank,
      date: dateStr,
      completed: false,
      userId: user?.id || ""
    });
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === 9) return;

    const newIndex = direction === 'up' ? index - 1 : index + 1;
    const newRank = newIndex + 1;
    const oldRank = index + 1;

    const targetItem = todos.find(t => t.rank === newRank);
    const sourceItem = todos.find(t => t.rank === oldRank);

    const updates = [];
    if (sourceItem) updates.push({ id: sourceItem.id, rank: newRank });
    if (targetItem) updates.push({ id: targetItem.id, rank: oldRank });

    if (updates.length > 0) {
      reorderTodos.mutate({ items: updates });
    }
  };

  const handleRollover = () => {
    const yesterday = formatDate(subDays(currentDate, 1));
    rolloverTodos.mutate({ from: yesterday, to: dateStr }, {
      onSuccess: (data) => {
        toast({
          title: "Tasks Rolled Over",
          description: `Moved ${data.count} unfinished tasks to today.`,
        });
      },
      onError: () => {
        toast({
          variant: "destructive",
          title: "Rollover Failed",
          description: "Could not move tasks. Please try again.",
        });
      }
    });
  };

  const completedCount = todos.filter(t => t.completed).length;
  const progress = todos.length > 0 ? (completedCount / 10) * 100 : 0;

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    
    const sourceIndex = result.source.index;
    const destIndex = result.destination.index;
    if (sourceIndex === destIndex) return;

    // Map visual slots 0-9 to existing todos or empty slots
    const slots = Array.from({ length: 10 }).map((_, i) => todos.find(t => t.rank === i + 1));
    
    const itemA = slots[sourceIndex];
    const itemB = slots[destIndex];

    const updates = [];
    if (itemA) updates.push({ id: itemA.id, rank: destIndex + 1 });
    if (itemB) updates.push({ id: itemB.id, rank: sourceIndex + 1 });

    if (updates.length > 0) {
      reorderTodos.mutate({ items: updates });
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-display selection:bg-primary/30">
      <header className="border-b border-border/40 bg-card/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-3xl mx-auto px-4 flex flex-col sm:flex-row sm:items-center sm:justify-between" style={{ paddingTop: '6px', paddingBottom: '6px' }}>
          {/* Logos row — centered on mobile, left-aligned on desktop */}
          <div className="flex items-center justify-center sm:justify-start gap-3">
            <img src={winnerWalkinLogo} alt="Winner Walkin Logo" className="w-auto" style={{ height: 'clamp(36px, 7vw, 64px)' }} />
            <img src={irkStopThink} alt="IRK Stop Think" className="w-auto" style={{ height: 'clamp(130px, 35vw, 200px)' }} />
          </div>
          {/* Controls row — centered on mobile, right-aligned on desktop */}
          <div className="flex items-center justify-center sm:justify-end gap-4" style={{ marginTop: '6px' }}>
            <div className="flex items-center gap-2 md:gap-4 bg-secondary/50 p-1.5 rounded-xl border border-white/5">
              <button onClick={handlePrevDay} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-foreground hover:text-white">
                <ChevronLeft size={20} />
              </button>
              <div className="flex items-center gap-2 px-2 cursor-pointer" onClick={handleToday}>
                <Calendar size={16} className="text-primary hidden sm:block" />
                <span className="font-display font-medium text-lg min-w-[100px] text-center text-foreground">
                  {isToday(currentDate) ? "TODAY" : format(currentDate, "MMM d")}
                </span>
              </div>
              <button onClick={handleNextDay} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-foreground hover:text-white">
                <ChevronRight size={20} />
              </button>
            </div>
            {user?.email === "brink@Winnerwalkin.com" && (
              <Link href="/admin">
                <Button variant="ghost" size="icon" title="Admin Dashboard" className="text-foreground hover:text-primary">
                  <Shield size={20} />
                </Button>
              </Link>
            )}
            <Button variant="ghost" size="icon" onClick={() => setIsDark(!isDark)} className="text-foreground hover:text-primary">
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </Button>
            <Button variant="ghost" size="icon" onClick={() => logout()} title="Logout" className="text-foreground hover:text-primary">
              <LogOut size={20} />
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full p-4 md:p-8 space-y-8">
        
        {/* Top Header & Logo */}
        <div className="flex flex-col items-center text-center space-y-6">
          <h2 className="text-4xl font-bold tracking-tight flex flex-col items-center font-display">
            <span>Winner Walkin</span>
          </h2>
          <div className="flex justify-center w-full overflow-visible py-2">
            <Logo />
          </div>
          <div className="space-y-4">
            <p className="text-primary text-3xl font-display tracking-wide uppercase">"Win The Day"</p>
            <p className="text-foreground text-3xl font-display tracking-wide uppercase">
              <span className="text-primary">W</span>hat's <span className="text-primary">I</span>mportant <span className="text-primary">N</span>ow
            </p>
          </div>
        </div>
        
        <section className="space-y-4">
          <div className="relative group overflow-hidden rounded-2xl border-4 border-primary/20 shadow-2xl">
            <img 
              src={visionBoardGraphic} 
              alt="Vision Board" 
              className="w-full h-auto"
            />
            <div className="absolute top-0 left-0 w-full h-[70%] flex items-center justify-center p-8 mt-3">
              {visionBoard?.imageUrl ? (
                <div className="relative w-full h-full group/image flex items-center justify-center">
                  <img 
                    src={visionBoard.imageUrl} 
                    alt="My Vision" 
                    className="w-full h-full object-cover rounded-lg shadow-inner"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/image:opacity-100 transition-opacity flex items-center justify-center rounded-lg">
                    <label className="cursor-pointer bg-primary text-white px-4 py-2 rounded-lg font-display font-bold hover:bg-primary/90">
                      CHANGE IMAGE
                      <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                    </label>
                  </div>
                </div>
              ) : (
                <label className="cursor-pointer flex flex-col items-center justify-center w-full h-full border-2 border-dashed border-white/40 rounded-lg hover:border-primary/60 transition-colors bg-white/5 backdrop-blur-sm group/upload">
                  <Target className="w-12 h-12 text-white/60 group-hover/upload:text-primary transition-colors mb-2" />
                  <span className="text-white/80 font-display font-bold group-hover/upload:text-white">UPLOAD YOUR VISION</span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                </label>
              )}
            </div>
          </div>
        </section>
        
        <section className="space-y-2">
          <div className="w-full flex justify-end pr-2">
            <span className="text-3xl font-bold font-display text-primary">{Math.round(progress)}%</span>
          </div>
          <div className="h-2 bg-secondary rounded-full overflow-hidden">
            <motion.div 
              className="h-full bg-primary"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            />
          </div>
        </section>

        <div className="flex justify-end">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRollover}
            disabled={rolloverTodos.isPending || !isToday(currentDate)}
            className="text-xs font-semibold gap-2 border-primary/20 hover:bg-primary/10 hover:text-primary hover:border-primary/50 transition-all"
          >
            <MoveRight size={14} />
            ROLLOVER YESTERDAY'S UNFINISHED
          </Button>
        </div>

        <DragDropContext onDragEnd={onDragEnd}>
          <Droppable droppableId="todos">
            {(provided) => (
              <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-3">
                {Array.from({ length: 10 }).map((_, i) => {
                  const rank = i + 1;
                  const todo = todos.find(t => t.rank === rank);
                  return (
                    <Draggable 
                      key={`slot-${i}`}
                      draggableId={`slot-${i}`}
                      index={i}
                    >
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          className={`${snapshot.isDragging ? "z-50 shadow-2xl scale-[1.02]" : ""}`}
                        >
                          <TodoSlot 
                            rank={rank}
                            todo={todo}
                            onToggle={() => todo && handleToggle(todo)}
                            onCreate={(content) => handleCreate(rank, content)}
                            onUpdate={(content) => todo && updateTodo.mutate({ id: todo.id, content, date: dateStr })}
                            onNoteUpdate={(note) => todo && handleNoteChange(todo.id, note)}
                            onDelete={() => todo && deleteTodo.mutate({ id: todo.id })}
                            onMoveUp={() => handleMove(i, 'up')}
                            onMoveDown={() => handleMove(i, 'down')}
                            isFirst={i === 0}
                            isLast={i === 9}
                            dragHandleProps={provided.dragHandleProps}
                          />
                        </div>
                      )}
                    </Draggable>
                  );
                })}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>

        <section className="space-y-4 pt-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-card p-4 rounded-xl border border-border/40 flex items-center gap-4">
              <div className="p-1 bg-primary/10 rounded-lg">
                <img src={winnerWalkinLogo} alt="Streak" className="w-10 h-10 object-contain" />
              </div>
              <div>
                <p className="text-xs text-foreground uppercase font-bold tracking-wider">Current Streak</p>
                <p className="text-2xl font-display font-bold text-foreground">{streak?.currentStreak || 0} DAYS</p>
              </div>
            </div>
            <div className="bg-card p-4 rounded-xl border border-border/40 flex items-center gap-4">
              <div className="p-1 bg-primary/10 rounded-lg">
                <img src={winnerWalkinLogo} alt="Trophies" className="w-10 h-10 object-contain" />
              </div>
              <div>
                <p className="text-xs text-foreground uppercase font-bold tracking-wider">Total Trophies</p>
                <p className="text-2xl font-display font-bold text-foreground">{streak?.totalTrophies || 0}</p>
              </div>
            </div>
            <div className="bg-card p-4 rounded-xl border border-border/40 flex items-center gap-4">
              <div className="p-1 bg-primary/10 rounded-lg">
                <img src={winnerWalkinLogo} alt="Best Streak" className="w-10 h-10 object-contain" />
              </div>
              <div>
                <p className="text-xs text-foreground uppercase font-bold tracking-wider">Best Streak</p>
                <p className="text-2xl font-display font-bold text-foreground">{streak?.bestStreak || 0} DAYS</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/40 pt-4 pb-4 mt-4">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <div className="flex items-end justify-center">
            <img src={winnerWalkinLogo} alt="Winner Walkin Logo" className="w-auto" style={{ height: 'clamp(36px, 7vw, 64px)' }} />
            <div style={{ height: 'calc(clamp(120px, 35vw, 200px) * 0.64)', overflow: 'hidden' }}>
              <img src={irkStopThinkFooter} alt="IRK Stop Think" className="w-auto block" style={{ height: 'clamp(120px, 35vw, 200px)' }} />
            </div>
          </div>
          <h3 className="text-lg font-bold font-display uppercase tracking-tight mt-2">
            <span className="text-white">Winner Walkin</span>{" "}
            <span className="text-primary">Daily Top 10 Tracker</span>
          </h3>
          <p className="text-foreground text-sm font-medium italic">Charles Schwab Paid $250,000 For This Tool. Now It's Yours.</p>
          <p className="text-foreground text-xs opacity-50 mt-2">&copy; {new Date().getFullYear()} Winner Walkin. Seize The Day</p>
        </div>
      </footer>
    </div>
  );
}

function TodoSlot({ 
  rank, todo, onToggle, onCreate, onUpdate, onNoteUpdate, onDelete, onMoveUp, onMoveDown, isFirst, isLast, dragHandleProps
}: {
  rank: number; todo?: Todo; onToggle: () => void; onCreate: (content: string) => void; onUpdate: (content: string) => void;
  onNoteUpdate: (note: string) => void; onDelete: () => void; onMoveUp: () => void; onMoveDown: () => void; isFirst: boolean; isLast: boolean; dragHandleProps?: any;
}) {
  const [inputValue, setInputValue] = useState(todo?.content || "");
  const [noteValue, setNoteValue] = useState(todo?.note || "");
  
  useEffect(() => {
    setInputValue(todo?.content || "");
    setNoteValue(todo?.note || "");
  }, [todo?.content, todo?.note]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      (e.target as HTMLInputElement).blur();
    }
  };

  const handleBlur = () => {
    if (todo) {
      if (inputValue.trim() !== todo.content) {
        if (inputValue.trim() === "") onDelete();
        else onUpdate(inputValue);
      }
    } else {
      if (inputValue.trim()) onCreate(inputValue);
    }
  };

  const handleNoteBlur = () => {
    if (todo && noteValue !== (todo.note || "")) onNoteUpdate(noteValue);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: rank * 0.05 }}
      className={`group relative flex flex-col gap-2 p-4 rounded-xl border border-border/40 transition-all duration-300 ${todo?.completed ? 'bg-card/30 opacity-70' : 'bg-card hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-0.5'} ${!todo && 'border-dashed border-border/30 bg-transparent'}`}
    >
      <div className="flex items-center gap-4">
        <div {...dragHandleProps} className="cursor-grab active:cursor-grabbing p-1 -ml-2 text-foreground/30 hover:text-primary transition-colors">
          <GripVertical size={20} />
        </div>
        <div className={`flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-lg font-display font-bold text-lg ${todo?.completed ? 'text-foreground/50' : 'text-primary bg-primary/10'}`}>{rank}</div>
        <button onClick={onToggle} disabled={!todo} className={`flex-shrink-0 transition-colors ${!todo ? 'invisible' : ''} ${todo?.completed ? 'text-green-500' : 'text-foreground/50 hover:text-primary'}`}>
          {todo?.completed ? <CheckCircle2 size={24} /> : <Circle size={24} />}
        </button>
        <div className="flex-1 flex flex-col">
          <input 
            type="text" 
            value={inputValue} 
            onChange={(e) => setInputValue(e.target.value)} 
            onBlur={handleBlur} 
            onKeyDown={handleKeyDown} 
            placeholder={todo ? "" : "Add a task..."} 
            className={`w-full bg-transparent border-none p-0 focus:ring-0 text-lg placeholder:text-foreground/50 ${todo?.completed ? 'line-through text-foreground/50' : 'text-foreground'}`} 
          />
          <textarea 
            value={noteValue} 
            onChange={(e) => setNoteValue(e.target.value)} 
            onBlur={handleNoteBlur} 
            placeholder="Add a task note here..." 
            className="w-full bg-primary/5 border border-primary/20 rounded-md p-2 focus:ring-1 focus:ring-primary/30 text-sm text-foreground placeholder:text-foreground/50 resize-none min-h-[60px] mt-2 block" 
            rows={2} 
            onInput={(e) => { 
              const target = e.target as HTMLTextAreaElement; 
              target.style.height = 'auto'; 
              target.style.height = target.scrollHeight + 'px'; 
            }} 
          />
        </div>
        <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={onMoveUp} disabled={isFirst || !todo} className="p-1 hover:bg-primary/20 rounded text-foreground hover:text-primary disabled:opacity-30"><ArrowUp size={14} /></button>
          <button onClick={onMoveDown} disabled={isLast || !todo} className="p-1 hover:bg-primary/20 rounded text-foreground hover:text-primary disabled:opacity-30"><ArrowDown size={14} /></button>
        </div>
      </div>
    </motion.div>
  );
}
