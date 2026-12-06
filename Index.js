import express from "express";
import bodyParser from "body-parser";
import pg from "pg";
import bcrypt from "bcrypt";
import session from "express-session";
import passport from "passport";
import { Strategy } from "passport-local";


const db = new pg.Client ({
    user: "postgres",
    host: "host.docker.internal",
    database: "NutriTrack",
    password: "Patoduro1!",
    port: 5432,
});

const app = express();
const port = 3000;
const saltRound = 10;

db.connect();

app.use(bodyParser.urlencoded({extended: true}));
app.use(express.static("public"));

app.use(session({
    secret: "Tantofazisso",
    resave: false,
    saveUninitialized: true,
        cookie: {
            maxAge: 1000 * 60 * 60 * 24,
        },
}));

app.use(passport.initialize());
app.use(passport.session());

function calculoCalorico(genero, peso, altura, idade){
    if(genero == "masculino"){
        const gastoRepouso = ( 10 * peso) + (6.25 * altura) - (5 * idade) + 5;
        return gastoRepouso;
    } else{
        const gastoRepouso = (10 * peso) + (6.25 * altura) - (5 * idade) - 161
        return gastoRepouso;
    }
};

function recomendacaoMinerais(genero, idade){
    if (genero == "masculino"){
        const recCalcio = 1000, recMagnesio = 410, recManganes = 2.3, recFosforo = 700, recFerro = 8,
            recSodio = 1500, recPotassio = 3400, recCobre = 0.9, recZinco = 11;
        return {recMagnesio, recManganes, recFosforo, recFerro, recSodio, recPotassio, recCobre, recZinco, recPotassio, recCalcio}
    } 
    if (genero == "masculino" && idade >= 70){
        const recCalcio = 1200, recMagnesio = 410, recManganes = 2.3, recFosforo = 700, recFerro = 8,
            recSodio = 1500, recPotassio = 3400, recCobre = 0.9, recZinco = 11;
        return {recMagnesio, recManganes, recFosforo, recFerro, recSodio, recPotassio, recCobre, recZinco, recPotassio, recCalcio}
    }
    if (genero == "feminino"){
        const recCalcio = 1000, recMagnesio = 315, recManganes = 1.8, recFosforo = 700, recFerro = 18,
            recSodio = 1500, recPotassio = 2600, recCobre = 0.9, recZinco = 8;
        return {recMagnesio, recManganes, recFosforo, recFerro, recSodio, recPotassio, recCobre, recZinco, recPotassio, recCalcio}
    }
    if (genero == "feminino" && idade > 50){
        const recCalcio = 1000, recMagnesio = 315, recManganes = 1.8, recFosforo = 700, recFerro = 8,
            recSodio = 1500, recPotassio = 2600, recCobre = 0.9, recZinco = 8;
        return {recMagnesio, recManganes, recFosforo, recFerro, recSodio, recPotassio, recCobre, recZinco, recPotassio, recCalcio}
    }

};

function recomendacaoVitaminas(genero, idade){
    if(genero == "masculino" && idade < 51){
        const recRetinol = 900, recTiamina = 1.2, recRiboflavina = 1.3, recPiridoxina = 1.3,
            recNiacina = 16, recVitaminaC = 90;
        return{recRetinol, recTiamina, recRiboflavina, recPiridoxina, recNiacina, recVitaminaC};
    } else if (genero == "masculino" && idade > 50){
        const recRetinol = 900, recTiamina = 1.2, recRiboflavina = 1.3, recPiridoxina = 1.7,
            recNiacina = 16, recVitaminaC = 90;
        return{recRetinol, recTiamina, recRiboflavina, recPiridoxina, recNiacina, recVitaminaC};
    } else if (genero == "feminino" && idade < 51){
        const recRetinol = 700, recTiamina = 1.1, recRiboflavina = 1.1, recPiridoxina = 1.3,
            recNiacina = 14, recVitaminaC = 75;
        return{recRetinol, recTiamina, recRiboflavina, recPiridoxina, recNiacina, recVitaminaC};
    } else if (genero == "feminino" && idade > 50){
        const recRetinol = 700, recTiamina = 1.1, recRiboflavina = 1.1, recPiridoxina = 1.5,
            recNiacina = 14, recVitaminaC = 75;
        return{recRetinol, recTiamina, recRiboflavina, recPiridoxina, recNiacina, recVitaminaC};
    }
}

function gastoCaloricoMet(metTempo, peso){
    const result = [];
    for(let i = 0; i< metTempo.length; i++){
        const gastoCalorico = (metTempo[i].met - 1) * peso * metTempo[i].tempo_hrs;
        result.push(gastoCalorico);
    };
        return result;
};

function gastoCaloricoTotal(gastoCaloricoExercicio, gastoRepouso){
    let gasto = 0;
    for(let i=0; i< gastoCaloricoExercicio.length; i++){
        gasto = gasto + gastoCaloricoExercicio[i];
    }
    return gastoRepouso + gasto;
};

function gastoNutriente(gastoTotal){
    const gastoProteina = (gastoTotal * 0.3) / 4;
    const gastoLipidieos = (gastoTotal * 0.25) / 9;
    const gastoCarboidrato = (gastoTotal * 0.45) / 4;
    const gastoFibraAlimentar = (gastoTotal / 1000) * 14;

    return {gastoProteina, gastoLipidieos, gastoCarboidrato, gastoFibraAlimentar};
};

function macroNutrientes(alimentosNutrientes){
    let proteina = 0, lipideos = 0, carboidratos = 0, colesterol = 0,
        fibraAlimentar = 0.


    for(let i=0; i< alimentosNutrientes.length; i++){
        switch (alimentosNutrientes[i].id_nutriente){
            case 3: proteina += (alimentosNutrientes[i].qtd_alimento / 100 ) * alimentosNutrientes[i].nutriente_100g;
                break;
            case 4:  lipideos += (alimentosNutrientes[i].qtd_alimento / 100 ) * alimentosNutrientes[i].nutriente_100g;
                break;
            case 5: colesterol += (alimentosNutrientes[i].qtd_alimento /100) * alimentosNutrientes[i].nutriente_100g;
                break;
            case 6: carboidratos += (alimentosNutrientes[i].qtd_alimento / 100 ) * alimentosNutrientes[i].nutriente_100g;
                break;
            case 7: fibraAlimentar +=(alimentosNutrientes[i].qtd_alimento / 100) * alimentosNutrientes[i].nutriente_100g;
                break;
        }
    };
    return {proteina, lipideos, colesterol, carboidratos, fibraAlimentar};
};

function minerais(alimentosNutrientes) {
    let calcio = 0, magnesio = 0, manganes = 0, fosforo = 0, ferro = 0,
        sodio = 0, potassio = 0, cobre = 0, zinco = 0;
        
    for(let i=0; i< alimentosNutrientes.length; i++){
        switch(alimentosNutrientes[i].id_nutriente){
            case 9: magnesio += (alimentosNutrientes[i].qtd_alimento / 100 ) * alimentosNutrientes[i].nutriente_100g;
                break;
            case 10: manganes += (alimentosNutrientes[i].qtd_alimento / 100 ) * alimentosNutrientes[i].nutriente_100g;
                break;
            case 11: fosforo += (alimentosNutrientes[i].qtd_alimento / 100 ) * alimentosNutrientes[i].nutriente_100g;
                break;
            case 12: ferro += (alimentosNutrientes[i].qtd_alimento / 100 ) * alimentosNutrientes[i].nutriente_100g;
                break;
            case 13: sodio += (alimentosNutrientes[i].qtd_alimento / 100 ) * alimentosNutrientes[i].nutriente_100g;
                break;
            case 14: potassio += (alimentosNutrientes[i].qtd_alimento / 100 ) * alimentosNutrientes[i].nutriente_100g;
                break;
            case 15: cobre += (alimentosNutrientes[i].qtd_alimento / 100 ) * alimentosNutrientes[i].nutriente_100g;
                break;
            case 17: zinco += (alimentosNutrientes[i].qtd_alimento / 100 ) * alimentosNutrientes[i].nutriente_100g;
                break;
            case 25: calcio += (alimentosNutrientes[i].qtd_alimento / 100 ) * alimentosNutrientes[i].nutriente_100g;
                break;
        }
    };
    return {magnesio, manganes, fosforo, ferro, sodio, potassio, cobre, zinco, calcio};  
};

function vitaminas(alimentosNutrientes){
    let retinol = 0, tiamina = 0, riboflavina = 0, piridoxina = 0, niacina = 0, vitaminaC = 0;

    for(let i=0; i< alimentosNutrientes.length; i++){
        switch(alimentosNutrientes[i].id_nutriente){
            case 17: retinol += (alimentosNutrientes[i].qtd_alimento / 100 ) * alimentosNutrientes[i].nutriente_100g;
                break  ;
            case 20: tiamina += (alimentosNutrientes[i].qtd_alimento / 100 ) * alimentosNutrientes[i].nutriente_100g;
                break;
            case 21: riboflavina += (alimentosNutrientes[i].qtd_alimento / 100 ) * alimentosNutrientes[i].nutriente_100g;
                break;
            case 22: piridoxina += (alimentosNutrientes[i].qtd_alimento / 100 ) * alimentosNutrientes[i].nutriente_100g;
                break;
            case 23: niacina += (alimentosNutrientes[i].qtd_alimento / 100 ) * alimentosNutrientes[i].nutriente_100g;
                break;
            case 24: vitaminaC += (alimentosNutrientes[i].qtd_alimento / 100 ) * alimentosNutrientes[i].nutriente_100g;
                break;
        }
    };
    return {retinol, tiamina, riboflavina, piridoxina, niacina, vitaminaC};
};


app.get("/", (req,res)=>{
    res.render("login.ejs");
})

app.get("/cadastro", (req, res)=>{
    res.render("cadastro.ejs");
});

app.get("/cronograma", async (req,res)=>{

    try{
    const id = req.user.id_usuario;

    const termo = req.query.campoBuscaExercicio;

    const alimento = req.query.campoBuscaAlimento;


    const result = await db.query("Select genero, idade, altura_cm, peso_atual FROM usuario WHERE id_usuario = $1", [id]);
    const user = result.rows[0];

    const metTempo = await db.query("SELECT eu.tempo_hrs, e.met FROM exercicios_usuario eu JOIN exercicios e ON eu.id_exercicio = e. id_exercicio WHERE id_usuario =$1", [id]);
    
    const gastoCaloricoExercicio = gastoCaloricoMet(metTempo.rows, user.peso_atual);

    const gastoRepouso = calculoCalorico(user.genero, user.peso_atual, user.altura_cm, user.idade);

    const gastoTotal = gastoCaloricoTotal(gastoCaloricoExercicio, gastoRepouso);

    const usuarioExercicios = await db.query("SELECT descricao, intensidade FROM exercicios as e JOIN exercicios_usuario as eu on e.id_exercicio = eu.id_exercicio WHERE id_usuario = $1", [id]);
    const usuarioMet =  usuarioExercicios.rows;

    const alimentoMostrar = await db.query("SELECT nome_alimento FROM alimentos WHERE nome_alimento ILIKE $1", [`%${alimento}%`]);
    const resultadoAlimento = alimentoMostrar.rows;

    const alimentoDia = await db.query("SELECT d.id_dia, d.dia, a.nome_alimento, uad.qtd_alimento, uad.id_alimentos FROM dia_semana d LEFT JOIN usuario_alimento_dia_horario uad  ON d.id_dia = uad.id_dia AND uad.id_usuario = $1 LEFT JOIN alimentos a  ON a.id_alimentos = uad.id_alimentos ORDER BY d.id_dia", [id]);
    const resultadoAlimentoDia = alimentoDia.rows;

    const busca = await db.query("SELECT descricao, intensidade FROM exercicios WHERE descricao ILIKE $1",[`%${termo}%`]);

    const alimentosNutrientes = await db.query("SELECT uad.qtd_alimento, an.nutriente_100g, an.id_nutriente, ds.dia, uad.id_alimentos FROM usuario_alimento_dia_horario uad JOIN alimento_nutriente an ON uad.id_alimentos = an.id_alimentos JOIN dia_semana ds ON uad.id_dia = ds.id_dia WHERE uad.id_usuario = $1 ORDER BY an.id_nutriente ASC",[id]);

    const macro = macroNutrientes(alimentosNutrientes.rows);

    const mineral = minerais(alimentosNutrientes.rows);

    const necessidadeDiaria = gastoNutriente(gastoTotal);

    const recMineral = recomendacaoMinerais(user.genero, user.idade);

    const vita = vitaminas(alimentosNutrientes.rows);

    const recVitaminas = recomendacaoVitaminas(user.genero, user.idade);

   
    res.render("cronograma.ejs", 
        {gastoTotal: gastoTotal,
         usuarioExercicios: usuarioMet,
         busca: busca.rows,
         resultadoAlimento: resultadoAlimento,
         resultadoAlimentoDia: resultadoAlimentoDia,
         necessidadeDiaria:necessidadeDiaria,
         macro:macro,
         mineral: mineral,
         vita: vita,
         recMineral: recMineral,
         recVitaminas: recVitaminas,
         alimentoId: alimentosNutrientes.rows
        });
    } catch (err){
        console.log(err);
    }
});

app.get("/receitas", async (req, res)=>{

    const pesquisarReceita = req.body.ingrediente;
    const response = await fetch("https://api.recipesage.com/compat/v2/discover/searchDiscoverRecipes", {
        method: "POST",
    "searchTerm": [pesquisarReceita],
    "languages": [
    "pt"
],
    });
    const informações = response.json();
    res.render("receitas.ejs",{informações:informações});
});

app.post("/cadastro", async (req, res)=>{
    const nome_usuario = req.body.nome_usuario;
    const email = req.body.email;
    const senha = req.body.senha;
    const genero = req.body.genero;
    const idade = req.body.idade;
    const altura = req.body.altura;
    const peso = req.body.peso;


    const checarEmail = await db.query("SELECT id_usuario FROM usuario WHERE LOWER(email) = $1", [email]);
    
    try{
        if(checarEmail.rowCount > 0)
        {
            return res.send("<script>alert('Email já cadastrado'); window.location.href='/';</script>");
        } else{
            bcrypt.hash(senha, saltRound, async (err, hash)=>{
                if(err){
                    console.log("Erro durante o hash", err);
                } else {
            const result = await db.query("INSERT INTO usuario (nome_usuario, email, senha, idade, genero, altura_cm, peso_atual) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *",[nome_usuario, email, hash, idade, genero, altura, peso]);
           const user = result.rows[0];
           req.login(user, (err)=>{
            console.log(err);
            res.redirect("/cronograma");
           });
        }
        });     
        }
            } catch(err) {
            console.log("Dados nao enviados");
            return res.send("<script>alert('Cadastro deu errado'); window.location.href='/cadastro';</script>");
                    }
} );

app.post("/", passport.authenticate("local", {
    successRedirect: "/cronograma",
    failureRedirect: "/",
}));

app.post("/cronograma", async (req,res)=>{

try{
    const id = req.user.id_usuario;
    const descricao = req.body.descricao;
    const tempo = req.body.tempoAtividade

    const nomeAlimento = req.body.nomeAlimento;
    const diaSemana = req.body.diaSemana;
    const qtdAlimento = req.body.qtdAlimento;


    if(descricao){

        const procurarIdExercicio = await db.query("SELECT id_exercicio FROM exercicios WHERE descricao = $1", [descricao]);
        const idExercicio = procurarIdExercicio.rows[0].id_exercicio;

         const salvar = await db.query("INSERT INTO exercicios_usuario(id_exercicio, id_usuario, tempo_hrs) VALUES ($1, $2, $3)", [idExercicio, id, tempo]);
    }

    if(nomeAlimento && diaSemana){
        const procurarIdAlimento = await db.query("SELECT id_alimentos FROM alimentos WHERE nome_alimento = $1",[nomeAlimento]);
        const idAlimento = procurarIdAlimento.rows[0].id_alimentos;

        const procurarIdDiaSemana = await db.query("SELECT id_dia FROM dia_semana WHERE dia = $1",[diaSemana]);
        const idDia = procurarIdDiaSemana.rows[0].id_dia;


        const salvar2 = await db.query("INSERT INTO usuario_alimento_dia_horario(id_usuario, id_alimentos, id_dia, qtd_alimento) VALUES($1, $2, $3, $4)", [id, idAlimento, idDia, qtdAlimento]);
    }


   res.redirect("/cronograma");
}  catch(err){
    console.log(err);
}


});

passport.use(new Strategy({
    usernameField: 'email',
    passwordField:'senha'
}, async function verify(email, senha, cb){
     try{
        const resultado = await db.query("SELECT * FROM usuario WHERE (email) = $1", [email]);

        if(resultado.rows.length > 0){
            const user = resultado.rows[0];
            const senhaChecar = user.senha;

            bcrypt.compare(senha, senhaChecar, (err, result)=>{
                if(err){
                   return cb(err);
                } else {
                    if(result){
                    return cb(null, user);
                    } else {
                        return cb(null, false);
                    }
                }
            });
        } else {
            return cb("Usuario não cadastrado");
        }
    } catch(err){
        return cb(err);
    }
}));

passport.serializeUser((user, cb)=>{
    cb(null, user);
});

passport.deserializeUser((user, cb)=>{
    cb(null, user);
});

app.listen(port, ()=>{
    console.log(`Server is running on port ${port}.`);
});