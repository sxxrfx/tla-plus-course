// Prints how the real TLA+ parser groups each expression in a file, one a line, or REJECT.
import java.io.*;
import java.nio.file.*;
import tla2sany.drivers.SANY;
import tla2sany.modanalyzer.SpecObj;
import tla2sany.semantic.*;
import util.SimpleFilenameToStream;

public class Tree {
  static String tree(ExprOrOpArgNode n) {
    if (n instanceof OpApplNode a) {
      StringBuilder s = new StringBuilder(a.getOperator().getName().toString());
      if (a.getArgs().length == 0) return s.toString();
      s.append('(');
      for (int i = 0; i < a.getArgs().length; i++) s.append(i > 0 ? "," : "").append(tree(a.getArgs()[i]));
      return s.append(')').toString();
    }
    return n instanceof StringNode t ? t.getRep().toString() : n.toString(0).trim();
  }
  public static void main(String[] args) throws Exception {
    Path dir = Path.of(args[0]);
    String head = Files.readString(dir.resolve("head.txt"));
    PrintStream out = System.out;
    PrintStream quiet = new PrintStream(OutputStream.nullOutputStream());
    System.setOut(quiet);
    for (String line : Files.readAllLines(dir.resolve("lines.txt"))) {
      Files.writeString(dir.resolve("T.tla"), "---- MODULE T ----\n" + head + "\nD == " + line + "\n====\n");
      String said = "REJECT";
      try {
        SpecObj spec = new SpecObj(dir.resolve("T.tla").toString(), new SimpleFilenameToStream(dir.toString()));
        SANY.frontEndInitialize(spec, quiet);
        SANY.frontEndParse(spec, quiet, false);
        if (spec.getParseErrors().isSuccess()) {
          SANY.frontEndSemanticAnalysis(spec, quiet, false);
          for (OpDefNode d : spec.getExternalModuleTable().getRootModule().getOpDefs())
            if (d.getName().toString().equals("D")) said = tree((ExprOrOpArgNode) d.getBody());
        }
      } catch (Exception x) { if (!(x.getMessage() + "").toLowerCase().contains("pars")) said = "REJECT"; }
      out.println(said);
    }
  }
}
