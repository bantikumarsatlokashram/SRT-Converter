import React, { useState, useRef, useCallback } from 'react';
import { UploadCloud, FileText, Download, FileType2, AlertCircle, CheckCircle2, X } from 'lucide-react';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import { cn } from './lib/utils';

export default function App() {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [parsedText, setParsedText] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const processFile = async (selectedFile: File) => {
    setError(null);
    setParsedText('');
    setFile(selectedFile);

    if (!selectedFile.name.toLowerCase().endsWith('.srt')) {
      setError('Please upload a valid .srt file.');
      setFile(null);
      return;
    }

    setIsProcessing(true);
    try {
      const text = await selectedFile.text();
      const extractedText = parseSrt(text);
      
      if (!extractedText.trim()) {
        throw new Error('No text could be extracted from this file. It might be empty or improperly formatted.');
      }
      
      setParsedText(extractedText);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred while parsing the file.');
      setFile(null);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const parseSrt = (srtContent: string): string => {
    const normalized = srtContent.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const blocks = normalized.split(/\n\n+/);
    const textLines: string[] = [];

    for (const block of blocks) {
      const lines = block.trim().split('\n');
      if (lines.length >= 2) {
        let textStartIndex = 1;
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].includes('-->')) {
            textStartIndex = i + 1;
            break;
          }
        }

        for (let i = textStartIndex; i < lines.length; i++) {
          const line = lines[i].trim();
          // Remove HTML tags like <i>, <b>, <font>
          const cleanLine = line.replace(/<[^>]+>/g, '');
          if (cleanLine) {
            textLines.push(cleanLine);
          }
        }
      }
    }

    // Join with spaces, and fix double spaces
    return textLines.join(' ').replace(/\s{2,}/g, ' ');
  };

  const downloadTxt = () => {
    if (!parsedText) return;
    const blob = new Blob([parsedText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file ? file.name.replace('.srt', '.txt') : 'subtitles.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadDocx = async () => {
    if (!parsedText) return;
    
    try {
      const doc = new Document({
        sections: [
          {
            properties: {},
            children: [
              new Paragraph({
                children: [new TextRun(parsedText)],
              }),
            ],
          },
        ],
      });

      const blob = await Packer.toBlob(doc);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file ? file.name.replace('.srt', '.docx') : 'subtitles.docx';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      setError('Failed to generate DOCX file.');
    }
  };

  const reset = () => {
    setFile(null);
    setParsedText('');
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans relative overflow-hidden flex items-center justify-center p-4 sm:p-8">
      {/* Animated Background Blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[40vw] h-[40vw] rounded-full bg-purple-600/30 blur-[120px] animate-pulse" style={{ animationDuration: '8s' }} />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40vw] h-[40vw] rounded-full bg-blue-600/30 blur-[120px] animate-pulse" style={{ animationDuration: '10s', animationDelay: '1s' }} />
      <div className="absolute top-[20%] right-[10%] w-[30vw] h-[30vw] rounded-full bg-teal-500/20 blur-[100px] animate-pulse" style={{ animationDuration: '12s', animationDelay: '2s' }} />

      {/* Main Glass Container */}
      <div className="relative w-full max-w-3xl bg-white/10 backdrop-blur-xl border border-white/20 shadow-[0_8px_32px_0_rgba(0,0,0,0.3)] rounded-3xl p-6 sm:p-10 z-10 flex flex-col gap-8 transition-all duration-500">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center p-3 bg-white/10 rounded-2xl mb-4 border border-white/10 shadow-inner">
            <FileType2 className="w-8 h-8 text-blue-300" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight bg-gradient-to-br from-white to-white/60 bg-clip-text text-transparent">
            SRT Converter
          </h1>
          <p className="text-slate-300/80 max-w-md mx-auto">
            Transform your subtitle files into clean, readable text or Word documents instantly.
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/20 border border-red-500/30 text-red-200 animate-in fade-in slide-in-from-top-4">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p className="text-sm font-medium">{error}</p>
            <button onClick={() => setError(null)} className="ml-auto p-1 hover:bg-white/10 rounded-lg transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Upload Area */}
        {!parsedText && !isProcessing && (
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              "relative group cursor-pointer flex flex-col items-center justify-center gap-4 p-12 rounded-2xl border-2 border-dashed transition-all duration-300 ease-out",
              isDragging 
                ? "border-blue-400 bg-blue-400/10 scale-[1.02]" 
                : "border-white/20 hover:border-white/40 hover:bg-white/5"
            )}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileInput}
              accept=".srt"
              className="hidden"
            />
            <div className="p-4 rounded-full bg-white/5 group-hover:bg-white/10 transition-colors duration-300 group-hover:scale-110">
              <UploadCloud className={cn("w-10 h-10 transition-colors", isDragging ? "text-blue-400" : "text-slate-300")} />
            </div>
            <div className="text-center space-y-1">
              <p className="text-lg font-medium text-slate-200">
                {isDragging ? "Drop your SRT file here" : "Click or drag to upload"}
              </p>
              <p className="text-sm text-slate-400">
                Only .srt files are supported
              </p>
            </div>
          </div>
        )}

        {/* Processing State */}
        {isProcessing && (
          <div className="flex flex-col items-center justify-center p-12 gap-4">
            <div className="w-12 h-12 border-4 border-blue-400/30 border-t-blue-400 rounded-full animate-spin" />
            <p className="text-slate-300 animate-pulse">Extracting text...</p>
          </div>
        )}

        {/* Results Area */}
        {parsedText && !isProcessing && (
          <div className="flex flex-col gap-6 animate-in fade-in zoom-in-95 duration-500">
            
            {/* File Info */}
            <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="p-2 bg-green-500/20 rounded-lg shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-green-400" />
                </div>
                <div className="truncate">
                  <p className="text-sm font-medium text-slate-200 truncate">{file?.name}</p>
                  <p className="text-xs text-slate-400">{parsedText.split(' ').length} words extracted</p>
                </div>
              </div>
              <button 
                onClick={reset}
                className="text-xs font-medium px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors shrink-0"
              >
                Convert Another
              </button>
            </div>

            {/* Preview */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-sm font-medium text-slate-300">Preview</h3>
              </div>
              <div className="relative rounded-xl bg-black/20 border border-white/10 overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-8 bg-gradient-to-b from-black/20 to-transparent pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-full h-8 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />
                <div className="p-5 max-h-60 overflow-y-auto text-sm text-slate-300 leading-relaxed custom-scrollbar">
                  {parsedText}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <button
                onClick={downloadTxt}
                className="group relative flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 transition-all duration-300 overflow-hidden"
              >
                <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]" />
                <FileText className="w-5 h-5 text-blue-300" />
                <span className="font-medium">Download .TXT</span>
              </button>
              
              <button
                onClick={downloadDocx}
                className="group relative flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-blue-600/80 hover:bg-blue-500/90 border border-blue-400/30 shadow-[0_0_20px_rgba(37,99,235,0.2)] hover:shadow-[0_0_25px_rgba(37,99,235,0.4)] transition-all duration-300 overflow-hidden"
              >
                <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]" />
                <Download className="w-5 h-5 text-white" />
                <span className="font-medium text-white">Download .DOCX</span>
              </button>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
