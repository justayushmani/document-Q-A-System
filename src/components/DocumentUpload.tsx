import React, { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Upload, FileText, File, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface DocumentUploadProps {
  onDocumentProcessed: (document: ProcessedDocument) => void;
}

export interface ProcessedDocument {
  id: string;
  name: string;
  type: string;
  size: number;
  chunks: number;
  uploadedAt: Date;
  url: string;
}

export const DocumentUpload: React.FC<DocumentUploadProps> = ({ onDocumentProcessed }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentFile, setCurrentFile] = useState<string>('');
  const { toast } = useToast();

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      processFile(files[0]);
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
  };

  const processFile = async (file: File) => {
    // Validate file type
    const allowedTypes = ['application/pdf', 'text/markdown', 'text/html', 'text/plain'];
    if (!allowedTypes.includes(file.type) && !file.name.match(/\.(pdf|md|html|txt)$/i)) {
      toast({
        title: "Unsupported file type",
        description: "Please upload PDF, Markdown, HTML, or text files only.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    setCurrentFile(file.name);
    setUploadProgress(0);

    try {
      // Upload file to Supabase Storage
      const { data, error } = await supabase.storage.from('documents').upload(`public/${file.name}`, file);
      if (error) throw error;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage.from('documents').getPublicUrl(`public/${file.name}`);

      // Simulate file processing with progress updates
      for (let i = 0; i <= 100; i += 10) {
        setUploadProgress(i);
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      // Processed document info
      const processedDoc: ProcessedDocument = {
        id: Date.now().toString(),
        name: file.name,
        type: file.type,
        size: file.size,
        chunks: Math.floor(file.size / 1000) + 10, // Mock chunk count
        uploadedAt: new Date(),
        url: publicUrl
      };

      onDocumentProcessed(processedDoc);
      toast({
        title: "Document uploaded and processed!",
        description: `${file.name} is now stored and ready for Q&A.`,
      });
    } catch (error) {
      toast({
        title: "Upload failed",
        description: "There was an error uploading your document.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
      setUploadProgress(0);
      setCurrentFile('');
    }
  };

  return (
    <Card className="border-2 border-dashed border-border hover:border-primary/50 transition-smooth">
      <CardContent className="p-8">
        <div
          className={`relative transition-smooth ${
            isDragging ? 'scale-105' : ''
          }`}
          onDrop={handleDrop}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
        >
          {isProcessing ? (
            <div className="text-center space-y-4">
              <div className="animate-spin mx-auto w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full"></div>
              <div className="space-y-2">
                <h3 className="font-semibold">Processing {currentFile}...</h3>
                <p className="text-sm text-muted-foreground">
                  Extracting text, creating chunks, and generating embeddings
                </p>
                <Progress value={uploadProgress} className="w-full max-w-xs mx-auto" />
              </div>
            </div>
          ) : (
            <div className="text-center space-y-6">
              <div className="flex justify-center">
                {isDragging ? (
                  <CheckCircle className="w-16 h-16 text-accent animate-bounce" />
                ) : (
                  <Upload className="w-16 h-16 text-muted-foreground" />
                )}
              </div>
              
              <div className="space-y-2">
                <h3 className="text-xl font-semibold">Upload your documents</h3>
                <p className="text-muted-foreground max-w-sm mx-auto">
                  Drag and drop PDF, Markdown, HTML, or text files here to start asking questions about their content.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button
                  variant="gradient"
                  onClick={() => document.getElementById('file-input')?.click()}
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Choose Files
                </Button>
                <input
                  id="file-input"
                  type="file"
                  multiple
                  accept=".pdf,.md,.html,.txt"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>

              <div className="text-xs text-muted-foreground">
                Supported formats: PDF, Markdown, HTML, TXT
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};