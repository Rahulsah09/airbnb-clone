const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const passportLocalMongoose = require("passport-local-mongoose");

const userSchema = new Schema ({
    email:{
        type: String,
        required: true,
    }
});

userSchema.plugin(passportLocalMongoose.default || passportLocalMongoose ); // auto create username, hasing and salting

module.exports = mongoose.model('User', userSchema);