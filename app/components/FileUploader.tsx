import React, { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { formatSize } from "~/lib/utils";

interface FileUploaderProps {
  onFileSelect?: (file: File | null) => void;
  id?: string; // Add id prop
}

const FileUploader = ({ onFileSelect, id }: FileUploaderProps) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      // Do something with the files
      const file = acceptedFiles[0] || null;
      setSelectedFile(file);
      onFileSelect?.(file);
    },
    [onFileSelect]
  );
   const handleRemoveFile = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation(); // 阻止事件冒泡到父元素
      setSelectedFile(null); // 将文件状态设为 null
      onFileSelect?.(null); // 通知父组件
    },
    [onFileSelect]
  );
  const maxFileSize = 20 * 1024 * 1024;
  const { getRootProps, getInputProps, isDragActive, acceptedFiles } =
    useDropzone({
      onDrop,
      multiple: false,
      accept: {
        "application/pdf": [],
        "application/msword": [],
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
          [],
      },
      maxSize: maxFileSize,
    });
  const file = acceptedFiles[0] || null;
  return (
    <div className="w-full gradient-border">
      <div {...getRootProps()}>
        <input {...getInputProps({ id })} />
        <div className="space-y-4 cursor-pointer">
          {selectedFile ? (
            <div
              className="uploader-selected-file flex items-center justify-between"
              onClick={(e) => e.stopPropagation()}
            >
              <img src="/images/pdf.png" alt="pdf icon" className="size-10" />
              <div>
                <p className="text-sm text-gray-700 font-semibold truncate max-w-xs">
                  {file.name}
                </p>
                <p className="text-sm text-gray-500">{formatSize(file.size)}</p>
              </div>
              <button
                className="hover:bg-gray-200 p-2 cursor-pointer"
                onClick={
                  handleRemoveFile
                }
              >
                <img
                  src="/icons/cross.svg"
                  alt="remove icon"
                  className="w-4 h-4"
                />
              </button>
            </div>
          ) : (
            <div>
              <div className="mx-auto w-16 h-16  flex items-center justify-center mb-2">
                <img
                  src="/icons/info.svg"
                  alt="upload icon"
                  className="size-20"
                />
              </div>
              <p className="text-lg text-gray-550">
                <span className="font-semibold">click to upload</span> or drag
                and drop
              </p>
              <p className="text-sm text-gray-550">
                PDF (max {formatSize(maxFileSize)})
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FileUploader;
