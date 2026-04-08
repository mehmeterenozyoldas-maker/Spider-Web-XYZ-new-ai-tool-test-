import React, { useEffect, useRef, useState } from 'react';
import { Engine } from '../engine/Engine';

export const Viewport = ({ onMetricsUpdate }: { onMetricsUpdate: (metrics: any) => void }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const engineRef = useRef<Engine | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!containerRef.current) return;
        
        try {
            const engine = new Engine(containerRef.current);
            engineRef.current = engine;

            const interval = setInterval(() => {
                if (engineRef.current) {
                    onMetricsUpdate({ ...engineRef.current.spider.metrics });
                }
            }, 100);

            return () => {
                clearInterval(interval);
                engine.dispose();
            };
        } catch (err: any) {
            console.error("Engine initialization error:", err);
            setError(err.message || String(err));
        }
    }, [onMetricsUpdate]);

    if (error) {
        return (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 text-red-500 font-mono p-8 text-center">
                <div>
                    <h2 className="text-2xl font-bold mb-4">ENGINE FAILURE</h2>
                    <p className="text-sm opacity-80">{error}</p>
                </div>
            </div>
        );
    }

    return <div ref={containerRef} className="absolute inset-0 z-0" />;
};
