import React, { useState } from "react";
import FileUploader from "~/components/FileUploader";
import Navbar from "~/components/Navbar";
import { usePuterStore } from "~/lib/puter";
import { convertPdfToImage } from "~/lib/pdf2img";
import { generateUUID } from "~/lib/utils";
import { prepareInstructions } from "../../constants";
import { useNavigate } from "react-router";

const upload = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const { auth, isLoading, fs, ai, kv } = usePuterStore();
 
  const navigate = useNavigate();
  const handleFileSelect = (file: File | null) => {
    setFile(file);
  };
  const handleAnalyze = async ({companyName, jobTitle, jobDescription, file}: { companyName: string, jobTitle: string, jobDescription: string, file: File }) => {
    setIsProcessing(true);
    setStatusText("Analyzing your resume...");
    const resume = await fs.upload([file]);
    if (!resume) {
      return setStatusText("Failed to upload resume");
    }
    setStatusText("Converting to image...");
    const imageFile = await convertPdfToImage(file);
    if (!imageFile) {
      return setStatusText("Failed to convert resume to image");
    }
    
    setStatusText("Analyzing image...");
    const image = await fs.upload([imageFile.file!]);
    if (!image) {
      return setStatusText("Failed to upload resume image");
    }
    setStatusText("Preparing data...");
    const uuid = generateUUID();
    const data = {
      uuid,
      resumePath: resume.path,
      imagePath: image.path,
      companyName,
      jobTitle,
      jobDescription,
      Feedback: "",
    };
    await kv.set(`resume:${uuid}`, JSON.stringify(data));

    // Dynamically import client-side modules
    const [{ getLLMClient }, { extractTextFromPDF }] = await Promise.all([
      import("~/lib/llm-client"),
      import("~/lib/pdfUtils"),
    ]);

    setStatusText("Extracting text from resume...");
    const resumeText = await extractTextFromPDF(file);

    setStatusText("Analyzing with Gemini...");
    const instructions = prepareInstructions({ jobTitle, jobDescription });
    const fullPrompt = `${instructions}` +
`
Here is the resume text:

${resumeText}`;

    const geminiClient = getLLMClient('gemini');
    const feedbackResponse = await geminiClient.generate({ prompt: fullPrompt, model: 'gemini-2.5-flash' });

    console.log("Gemini Raw Response Content:", feedbackResponse.content); // Log raw content

    if (!feedbackResponse || !feedbackResponse.content) {
      return setStatusText("Failed to analyze resume with Gemini.");
    }

    setStatusText("Saving feedback...");
    // Attempt to parse the JSON string from the AI response
    try {
      let jsonString = feedbackResponse.content;
      // Remove Markdown code block if present
      if (jsonString.startsWith('```json')) {
        jsonString = jsonString.substring(7, jsonString.lastIndexOf('```')).trim();
      }
      data.Feedback = JSON.parse(jsonString);
      console.log(`Parsed Feedback (data.Feedback):
`, data.Feedback); // Log parsed feedback
    } catch (error) {
      console.error("Failed to parse JSON from Gemini response:", error);
      // Handle cases where the response is not a valid JSON string
      // You might want to set a default error feedback object here
      return setStatusText("Failed to process AI feedback. The response was not valid JSON.");
    }

    await kv.set(`resume:${uuid}`, JSON.stringify(data));
    setStatusText("Analysis complete!");
    setIsProcessing(false);
    
    navigate(`/resume/${uuid}`);
    
  }
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const companyName = formData.get("company-name") as string;
    const jobTitle = formData.get("job-title") as string;
    const jobDescription = formData.get("job-description") as string;
    // const resume = formData.get("resume") as File;
    if (!file) {
      alert("Please upload a resume");
      return;
    }
    handleAnalyze({companyName, jobTitle, jobDescription, file})
  };
  
  return (
    <main className="bg-[url('/images/bg-main.svg')] bg-cover">
      <Navbar />
      <section className="main-section">
        <div className="page-heading py-16">
          <h1>Upload Your Resume</h1>
          {isProcessing ? (
            <>
              <h2>{statusText}</h2>
              <img src="/images/resume-scan.gif" className="w-full" />
            </>
          ) : (
            <h2>Drop your resume for an ATS scpre and improvement tips</h2>
          )}
          {!isProcessing && (
            <form
              id="upload-form"
              onSubmit={handleSubmit}
              className="flex flex-col gap-4 mt-8"
            >
              <div className="form-div">
                <label htmlFor="company-name">Company Name</label>
                <input
                  type="text"
                  name="company-name"
                  id="company-name"
                  placeholder="Company Name"
                />
              </div>
              <div className="form-div">
                <label htmlFor="job-title">Job Title</label>
                <input type="text" name="job-title" id="job-title" placeholder="Job Title" />
              </div>
              <div className="form-div">
                <label htmlFor="job-description">Job Description</label>
                <textarea
                  rows={5}
                  name="job-description"
                  id="job-description"
                  placeholder="Job Description"
                />
              </div>
              <div className="form-div">
                <label htmlFor="uploader">Upload Resume </label>
                <FileUploader onFileSelect={handleFileSelect} id="uploader" />
              </div>
              <button type="submit" className="primary-button">
                Analyze Resume
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
};

export default upload;
