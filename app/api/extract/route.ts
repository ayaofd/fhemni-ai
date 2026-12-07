
import { NextResponse } from "next/server";
import { PDFParse } from "pdf-parse";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    // Vérification du fichier
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Aucun fichier sélectionné." },
        { status: 400 }
      );
    }

    // Vérification du format PDF
    if (file.type !== "application/pdf") {
      return NextResponse.json(
        { error: "Veuillez importer un fichier PDF." },
        { status: 400 }
      );
    }

    // Vérification de la taille
    if (file.size > 4 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Le fichier dépasse 4 Mo." },
        { status: 400 }
      );
    }

    // Conversion du fichier
    const buffer = Buffer.from(await file.arrayBuffer());

    // Initialisation du lecteur PDF
    const parser = new PDFParse({
      data: buffer,
    });

    try {
      // Extraction du texte
      const result = await parser.getText();

      if (!result.text.trim()) {
        return NextResponse.json(
          { error: "Aucun texte détecté dans le document." },
          { status: 422 }
        );
      }

      // Retourner le résultat
      return NextResponse.json({
        success: true,
        fileName: file.name,
        text: result.text,
      });

    } finally {
      await parser.destroy();
    }

  } catch (error) {
    console.error("Erreur PDF :", error);

    return NextResponse.json(
      { error: "Impossible de lire le document." },
      { status: 500 }
    );
  }
}
