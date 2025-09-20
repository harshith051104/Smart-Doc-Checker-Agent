import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, File, X, AlertCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';
import './FileUpload.css';

const FileUpload = ({ onUploadComplete }) => {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);

  const onDrop = useCallback((acceptedFiles) => {
    if (files.length + acceptedFiles.length > 3) {
      toast.error('Maximum 3 documents allowed');
      return;
    }
    
    setFiles(prev => [...prev, ...acceptedFiles]);
  }, [files]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt']
    },
    maxFiles: 3
  });

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (files.length < 2) {
      toast.error('Please upload at least 2 documents for comparison');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    
    files.forEach(file => {
      formData.append('files', file);
    });
    formData.append('user_id', 'default_user');

    try {
      const response = await fetch('http://localhost:8000/api/upload', {
        method: 'POST',
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        onUploadComplete(data.analysis_id);
        setFiles([]);
      } else {
        throw new Error('Upload failed');
      }
    } catch (error) {
      toast.error('Failed to upload documents');
      console.error('Upload error:', error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="file-upload-container">
      <div className="upload-header">
        <h2>Upload Documents for Analysis</h2>
        <p>Upload 2-3 documents to check for contradictions and conflicts</p>
      </div>

      <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''}`}>
        <input {...getInputProps()} />
        <Upload size={48} className="upload-icon" />
        <p className="dropzone-text">
          {isDragActive 
            ? 'Drop the files here...' 
            : 'Drag & drop documents here, or click to select'}
        </p>
        <p className="file-types">Supported: PDF, DOC, DOCX, TXT</p>
      </div>

      {files.length > 0 && (
        <div className="selected-files">
          <h3>Selected Documents ({files.length}/3)</h3>
          <div className="file-list">
            {files.map((file, index) => (
              <div key={index} className="file-item">
                <File size={20} />
                <span className="file-name">{file.name}</span>
                <span className="file-size">
                  ({(file.size / 1024).toFixed(1)} KB)
                </span>
                <button 
                  className="remove-btn"
                  onClick={() => removeFile(index)}
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {files.length >= 2 && (
        <div className="billing-notice">
          <AlertCircle size={16} />
          <span>
            Billing: ${(files.length * 0.50).toFixed(2)} for document analysis
            + $1.00 for report generation
          </span>
        </div>
      )}

      <button 
        className="upload-btn"
        onClick={handleUpload}
        disabled={files.length < 2 || uploading}
      >
        {uploading ? 'Uploading...' : 'Analyze Documents'}
      </button>
    </div>
  );
};

export default FileUpload;