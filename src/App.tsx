/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Viewport } from './components/Viewport';
import { Activity, Shield, Zap, Crosshair, Database, Cpu, Wind } from 'lucide-react';

export default function App() {
    const [metrics, setMetrics] = useState({
        state: 'IDLE',
        speed: 0,
        stability: 100,
        gaitPhase: 0
    });

    return (
        <div className="relative w-full h-screen bg-black overflow-hidden font-mono text-orange-500 selection:bg-orange-900">
            <Viewport onMetricsUpdate={setMetrics} />
            
            {/* Vignette */}
            <div className="absolute inset-0 pointer-events-none z-10 bg-[radial-gradient(circle,rgba(0,0,0,0)_20%,rgba(0,0,0,1)_100%)]" />
            
            {/* Scanlines */}
            <div className="absolute inset-0 pointer-events-none z-10 opacity-10 bg-[linear-gradient(transparent_50%,rgba(0,0,0,1)_50%)] bg-[length:100%_4px]" />

            {/* HUD Overlay */}
            <div className="absolute inset-0 pointer-events-none z-20 p-6 flex flex-col justify-between">
                
                {/* Top Bar */}
                <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-2xl font-bold tracking-widest text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.8)]">
                            APEX-SIM <span className="text-orange-500">v10.0.0</span>
                        </h1>
                        <p className="text-sm opacity-80 mt-1">BIOMECHANICAL KINEMATICS ENGINE</p>
                        <div className="mt-4 flex items-center gap-2 text-xs bg-orange-950/40 border border-orange-900/50 p-2 rounded backdrop-blur-sm w-fit">
                            <Database size={14} />
                            <span>SPECIMEN: THERAPHOSIDAE</span>
                            <span className="mx-2 text-orange-700">|</span>
                            <span>SETAE: 441,000+</span>
                        </div>
                    </div>
                    
                    <div className="text-right flex flex-col items-end gap-2">
                        <div className="flex items-center gap-2 text-xs bg-black/60 border border-orange-900/50 p-2 rounded backdrop-blur-sm">
                            <Cpu size={14} className="animate-pulse text-orange-400" />
                            <span>NEURAL LINK: ACTIVE</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs bg-black/60 border border-orange-900/50 p-2 rounded backdrop-blur-sm">
                            <Wind size={14} />
                            <span>ENV: DYNAMIC TERRAIN</span>
                        </div>
                    </div>
                </div>

                {/* Bottom Bar */}
                <div className="flex justify-between items-end">
                    
                    {/* Controls */}
                    <div className="bg-black/60 border border-orange-900/50 p-4 rounded backdrop-blur-sm">
                        <h2 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                            <Zap size={16} className="text-orange-500" />
                            MOTOR CORTEX OVERRIDE
                        </h2>
                        <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-xs">
                            <div className="flex justify-between items-center gap-4">
                                <span>LOCOMOTION</span>
                                <span className="flex gap-1">
                                    <Kbd>W</Kbd><Kbd>A</Kbd><Kbd>S</Kbd><Kbd>D</Kbd>
                                </span>
                            </div>
                            <div className="flex justify-between items-center gap-4">
                                <span>DEFENSE POSTURE</span>
                                <Kbd>HOLD X</Kbd>
                            </div>
                            <div className="flex justify-between items-center gap-4">
                                <span>STRIKE / LUNGE</span>
                                <Kbd>PRESS Z</Kbd>
                            </div>
                        </div>
                    </div>

                    {/* Telemetry */}
                    <div className="bg-black/80 border border-orange-500/50 p-4 rounded backdrop-blur-md min-w-[250px] shadow-[0_0_20px_rgba(255,100,0,0.1)]">
                        <h2 className="text-sm font-bold text-white mb-3 flex items-center gap-2 border-b border-orange-900/50 pb-2">
                            <Activity size={16} className="text-orange-500" />
                            LIVE TELEMETRY
                        </h2>
                        
                        <div className="space-y-3 text-xs">
                            <div className="flex justify-between items-center">
                                <span className="opacity-70">STATE</span>
                                <span className={`font-bold ${
                                    metrics.state === 'ATTACK' ? 'text-red-500 animate-pulse drop-shadow-[0_0_8px_rgba(255,0,0,0.8)]' : 
                                    metrics.state === 'DEFENSE' ? 'text-yellow-500 drop-shadow-[0_0_8px_rgba(255,200,0,0.8)]' : 
                                    'text-white'
                                }`}>
                                    {metrics.state}
                                </span>
                            </div>
                            
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <span className="opacity-70">VELOCITY</span>
                                    <span>{Math.abs(metrics.speed).toFixed(1)} cm/s</span>
                                </div>
                                <ProgressBar value={Math.abs(metrics.speed) / 60} color="bg-orange-500" />
                            </div>

                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <span className="opacity-70">GAIT PHASE (TETRAPOD)</span>
                                    <span>{metrics.gaitPhase.toFixed(2)}</span>
                                </div>
                                <ProgressBar value={metrics.gaitPhase} color="bg-blue-500" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function Kbd({ children }: { children: React.ReactNode }) {
    return (
        <kbd className="bg-white/10 border border-white/30 text-white px-1.5 py-0.5 rounded text-[10px] font-sans shadow-[0_2px_0_rgba(255,255,255,0.2)]">
            {children}
        </kbd>
    );
}

function ProgressBar({ value, color }: { value: number, color: string }) {
    return (
        <div className="h-1.5 w-full bg-orange-950/50 rounded overflow-hidden">
            <div 
                className={`h-full ${color} transition-all duration-100 ease-linear`} 
                style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }}
            />
        </div>
    );
}

